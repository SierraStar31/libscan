import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9334;
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const route = process.argv[2] ?? "/login";

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--no-first-run",
  "--disable-gpu",
  "--user-data-dir=/tmp/libscan-chrome-diag",
  "about:blank",
]);

let ws;
let nextId = 1;
const pending = new Map();

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`timeout ${method}`));
      }
    }, 15000);
  });
}

async function main() {
  let target;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      target = list.find((item) => item.type === "page");
      if (target) break;
    } catch {}
    await sleep(250);
  }

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  const cookies = process.env.SESSION_COOKIES;
  if (cookies) {
    const [name, ...rest] = cookies.split("=");
    await send("Network.enable");
    await send("Network.setCookie", {
      name,
      value: rest.join("="),
      domain: "localhost",
      path: "/",
    });
  }

  await send("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 800,
    deviceScaleFactor: 2,
    mobile: true,
  });

  await send("Page.navigate", { url: `${BASE}${route}` });
  await sleep(2500);

  const { result } = await send("Runtime.evaluate", {
    expression: `(() => {
      const de = document.documentElement;
      const out = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right <= de.clientWidth + 1) continue;
        const s = getComputedStyle(el);
        out.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
          right: Math.round(r.right),
          width: Math.round(r.width),
          left: Math.round(r.left),
          position: s.position,
          overflowX: s.overflowX,
          whiteSpace: s.whiteSpace,
        });
      }
      return JSON.stringify({
        scrollWidth: de.scrollWidth,
        clientWidth: de.clientWidth,
        innerWidth: window.innerWidth,
        bodyScroll: document.body.scrollWidth,
        offenders: out.slice(0, 12),
      }, null, 2);
    })()`,
    returnByValue: true,
  });

  console.log(result.value);
  ws.close();
  chrome.kill();
}

main().catch((error) => {
  console.error(error.message);
  ws?.close();
  chrome.kill();
  process.exit(1);
});
