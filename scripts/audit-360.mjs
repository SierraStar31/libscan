// Audit responsif: ukur scrollWidth vs clientWidth di lebar 360 px
// memakai Chrome DevTools Protocol. Jalankan dengan: node scripts/audit-360.mjs
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

const routes = [
  "/",
  "/books",
  "/login",
  "/register",
  "/verify",
  "/forgot-password",
  "/reset-password",
  "/akses-ditolak",
  "/scan",
  "/my-loans",
  "/my-loans?tab=history",
  "/my-loans?tab=fines",
  "/my-reservations",
  "/admin/dashboard",
  "/admin/return",
  "/admin/loans",
  "/admin/fines",
  "/admin/books",
  "/admin/books/new",
  "/admin/qr-print",
  "/admin/users",
];

const sessionCookies = process.env.SESSION_COOKIES ?? "";

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--user-data-dir=/tmp/libscan-chrome-audit",
  "about:blank",
]);

let ws;
let nextId = 1;
const pending = new Map();
const consoleErrors = [];

function send(method, params = {}, sessionId) {
  const id = nextId++;
  const payload = { id, method, params };
  if (sessionId) payload.sessionId = sessionId;
  ws.send(JSON.stringify(payload));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`timeout ${method}`));
      }
    }, 20000);
  });
}

async function main() {
  let target;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      target = list.find((item) => item.type === "page");
      if (target) break;
    } catch {
      // chrome belum siap
    }
    await sleep(250);
  }
  if (!target) throw new Error("Chrome tidak siap");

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
      return;
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      consoleErrors.push(
        message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "),
      );
    }
    if (message.method === "Runtime.exceptionThrown") {
      consoleErrors.push(message.params.exceptionDetails.text);
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");

  if (sessionCookies) {
    const [name, ...rest] = sessionCookies.split("=");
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

  const rows = [];
  for (const route of routes) {
    consoleErrors.length = 0;
    await send("Page.navigate", { url: `${BASE}${route}` });
    await sleep(1400);

    const { result } = await send("Runtime.evaluate", {
      expression: `(() => {
        const de = document.documentElement;
        const overflowing = [...document.querySelectorAll('body *')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            const style = getComputedStyle(el);
            if (style.position === 'fixed') return false;
            return r.right > de.clientWidth + 1;
          })
          .slice(0, 3)
          .map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').slice(0,2).join('.') : ''));
        return JSON.stringify({
          scrollWidth: de.scrollWidth,
          clientWidth: de.clientWidth,
          overflowing,
        });
      })()`,
      returnByValue: true,
    });

    const data = JSON.parse(result.value);
    const overflow = data.scrollWidth - data.clientWidth;
    rows.push({
      route,
      overflow,
      offenders: data.overflowing,
      consoleErrors: consoleErrors.length,
      messages: [...new Set(consoleErrors)].slice(0, 2),
    });
  }

  const width = Math.max(...rows.map((row) => row.route.length));
  console.log(`\nAudit 360 px (${BASE})\n`);
  for (const row of rows) {
    const status = row.overflow > 0 ? "OVERFLOW" : "ok";
    console.log(
      `${row.route.padEnd(width)}  ${String(row.overflow).padStart(4)}px  ${status}${
        row.consoleErrors ? `  console-error=${row.consoleErrors}` : ""
      }${row.overflow > 0 && row.offenders.length ? `  ${row.offenders.join(", ")}` : ""}`,
    );
  }

  const noisy = rows.filter((row) => row.consoleErrors > 0);
  if (noisy.length > 0) {
    console.log("\nError konsol:");
    for (const row of noisy) {
      for (const message of row.messages) {
        console.log(`  ${row.route}: ${message.slice(0, 160)}`);
      }
    }
  }

  const failures = rows.filter((row) => row.overflow > 0);
  console.log(
    `\n${failures.length === 0 ? "LULUS" : "GAGAL"}: ${rows.length - failures.length}/${rows.length} halaman tanpa overflow horizontal.\n`,
  );

  ws.close();
  chrome.kill();
  process.exit(failures.length === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("audit gagal:", error.message);
  ws?.close();
  chrome.kill();
  process.exit(2);
});
