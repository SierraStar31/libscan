// Audit keyboard: jumlah kontrol fokusabel, Escape menutup dialog,
// dan cincin fokus terlihat. Jalankan: node scripts/audit-keyboard.mjs [route]
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9335;
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const routes = process.argv.slice(2);

const targets = routes.length
  ? routes
  : ["/login", "/books", "/my-loans", "/my-reservations", "/admin/loans", "/admin/users"];

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--no-first-run",
  "--disable-gpu",
  "--user-data-dir=/tmp/libscan-chrome-kbd",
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

async function evaluate(expression) {
  const { result } = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return result.value;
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
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 800,
    deviceScaleFactor: 2,
    mobile: true,
  });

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

  const rows = [];

  for (const route of targets) {
    await send("Page.navigate", { url: `${BASE}${route}` });
    await sleep(1600);

    const report = await evaluate(`(() => {
      const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      const nodes = [...document.querySelectorAll(selector)].filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && style.visibility !== 'hidden';
      });

      const accessibleName = (el) => {
        const aria = el.getAttribute('aria-label');
        if (aria && aria.trim()) return aria.trim();
        const labelledBy = el.getAttribute('aria-labelledby');
        if (labelledBy) {
          const text = labelledBy.split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? '')
            .join(' ')
            .trim();
          if (text) return text;
        }
        if (el.labels && el.labels.length > 0) {
          const text = [...el.labels].map((label) => label.textContent ?? '').join(' ').trim();
          if (text) return text;
        }
        const text = (el.innerText || '').trim();
        if (text) return text;
        const title = el.getAttribute('title');
        if (title && title.trim()) return title.trim();
        const alt = el.querySelector('img[alt]')?.getAttribute('alt');
        if (alt && alt.trim()) return alt.trim();
        return '';
      };

      const unnamed = nodes.filter((el) => accessibleName(el) === '')
        .map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''));

      const smallTargets = nodes.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.height < 44 && r.width < 44;
      }).length;

      return JSON.stringify({
        focusable: nodes.length,
        unnamed: unnamed.slice(0, 4),
        smallTargets,
        h1: document.querySelectorAll('h1').length,
        dialog: document.querySelectorAll('dialog').length,
      });
    })()`);

    const data = JSON.parse(report);

    // uji Escape pada dialog bila ada tombol yang membuka dialog
    let escapeWorks = "n/a";
    const hasDialogTrigger = await evaluate(`(() => {
      const buttons = [...document.querySelectorAll('button')];
      return buttons.some((b) => /perpanjang|batalkan|tandai lunas|tandai hilang|nonaktifkan|hapus|ubah peran|lunasi semua/i.test(b.innerText || ''));
    })()`);

    if (hasDialogTrigger) {
      const opened = await evaluate(`(async () => {
        const buttons = [...document.querySelectorAll('button')];
        const target = buttons.find((b) => /perpanjang|batalkan|tandai lunas|tandai hilang|nonaktifkan|hapus|ubah peran|lunasi semua/i.test(b.innerText || '') && !b.disabled);
        if (!target) return false;
        target.click();
        await new Promise((r) => setTimeout(r, 400));
        const dialog = document.querySelector('dialog[open]');
        return Boolean(dialog);
      })()`);

      if (opened) {
        await send("Input.dispatchKeyEvent", {
          type: "rawKeyDown",
          key: "Escape",
          code: "Escape",
          windowsVirtualKeyCode: 27,
        });
        await send("Input.dispatchKeyEvent", {
          type: "keyUp",
          key: "Escape",
          code: "Escape",
          windowsVirtualKeyCode: 27,
        });
        await sleep(500);
        const closed = await evaluate(
          `document.querySelector('dialog[open]') === null`,
        );
        escapeWorks = closed ? "ya" : "TIDAK";
      } else {
        escapeWorks = "dialog tidak terbuka";
      }
    }

    // uji cincin fokus: fokuskan kontrol pertama lalu baca outline
    const focusRing = await evaluate(`(() => {
      const el = document.querySelector('a[href], button:not([disabled]), input:not([disabled])');
      if (!el) return 'tidak ada kontrol';
      el.focus();
      const style = getComputedStyle(el);
      const width = parseFloat(style.outlineWidth) || 0;
      return width > 0 ? 'ya (' + style.outlineWidth + ')' : 'TIDAK';
    })()`);

    rows.push({ route, ...data, escapeWorks, focusRing });
  }

  const width = Math.max(...rows.map((row) => row.route.length));
  console.log(`\nAudit keyboard (${BASE})\n`);
  for (const row of rows) {
    const issues = [];
    if (row.unnamed.length > 0) issues.push(`tanpa-nama=${row.unnamed.join(",")}`);
    if (row.h1 !== 1) issues.push(`h1=${row.h1}`);
    if (row.escapeWorks === "TIDAK") issues.push("Escape gagal");
    if (row.focusRing.startsWith("TIDAK")) issues.push("fokus tak terlihat");
    console.log(
      `${row.route.padEnd(width)}  fokusabel=${String(row.focusable).padStart(3)}  escape=${row.escapeWorks.padEnd(18)}  fokus=${row.focusRing.padEnd(10)} ${issues.length ? "MASALAH: " + issues.join("; ") : "ok"}`,
    );
  }

  const failed = rows.filter(
    (row) =>
      row.unnamed.length > 0 ||
      row.h1 !== 1 ||
      row.escapeWorks === "TIDAK" ||
      row.focusRing.startsWith("TIDAK"),
  );
  console.log(
    `\n${failed.length === 0 ? "LULUS" : "GAGAL"}: ${rows.length - failed.length}/${rows.length} halaman.\n`,
  );

  ws.close();
  chrome.kill();
  process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("audit gagal:", error.message);
  ws?.close();
  chrome.kill();
  process.exit(2);
});
