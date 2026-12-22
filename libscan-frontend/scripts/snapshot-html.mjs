// Snapshot HTML mandiri untuk dokumentasi UI.
// Memuat tiap halaman/state lewat headless Chrome, lalu menulis file HTML
// dengan CSS, font, dan gambar sudah di-inline (tanpa script).
// Jalankan dengan: node scripts/snapshot-html.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { SignJWT } from "jose";
import pg from "pg";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9347;
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.resolve(process.env.OUT_DIR ?? "../documents/ui-snapshots");
const TOKENS_FILE = process.env.SNAP_TOKENS ?? "/tmp/libscan-snap-tokens.json";

const env = Object.fromEntries(
  fs
    .readFileSync(".env", "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const SNAPSHOT_USERS = {
  rina: "2412005@students.universitasmulia.ac.id",
  dewi: "2412002@students.universitasmulia.ac.id",
  andi: "2412003@students.universitasmulia.ac.id",
  siti: "2412004@students.universitasmulia.ac.id",
  eko: "2413031@students.universitasmulia.ac.id",
  admin: "admin@perpustakaan.example.ac.id",
};

let tokens = {};
let BOOK_ID = "ca9f49f0-dfd0-47ec-8928-2f8081d41ec4";
let LOAN_ID = "96588398-2a52-49fc-b3ba-4b76e9a4df5d";
let AVAILABLE_CODE = "BK-000211";

async function loadSnapshotContext() {
  if (fs.existsSync(TOKENS_FILE)) {
    tokens = JSON.parse(fs.readFileSync(TOKENS_FILE, "utf8"));
  }
  const client = new pg.Client({ connectionString: env.DATABASE_URL });
  await client.connect();
  try {
    const ids = {};
    for (const [key, email] of Object.entries(SNAPSHOT_USERS)) {
      const result = await client.query('select id from "User" where email = $1', [email]);
      ids[key] = result.rows[0]?.id;
    }
    if (env.JWT_SECRET && Object.values(ids).every(Boolean)) {
      const secret = new TextEncoder().encode(env.JWT_SECRET);
      for (const [key, id] of Object.entries(ids)) {
        tokens[key] = await new SignJWT({})
          .setProtectedHeader({ alg: "HS256" })
          .setSubject(id)
          .setIssuedAt()
          .setExpirationTime("8h")
          .sign(secret);
      }
    }
    const book = await client.query(
      'select id from "Book" where "deletedAt" is null order by title asc limit 1',
    );
    if (book.rows[0]) BOOK_ID = book.rows[0].id;
    const loan = await client.query(
      'select id from "Loan" where status = \'ACTIVE\' order by "dueDate" asc limit 1',
    );
    if (loan.rows[0]) LOAN_ID = loan.rows[0].id;
    const copy = await client.query(
      'select code from "BookCopy" where status = \'AVAILABLE\' order by code asc limit 1',
    );
    if (copy.rows[0]) AVAILABLE_CODE = copy.rows[0].code;
  } finally {
    await client.end();
  }
}

const snapshots = [
  { name: "01-landing", title: "Landing page", group: "Publik", url: "/", width: 1280, height: 900 },
  { name: "02-katalog", title: "Katalog buku", group: "Publik", url: "/books", width: 1280, height: 900 },
  { name: "03-detail-buku", title: "Detail buku", group: "Publik", url: `/books/${BOOK_ID}`, width: 1280, height: 900 },
  { name: "04-login", title: "Masuk", group: "Publik", url: "/login", width: 390, height: 844 },
  { name: "05-register", title: "Daftar anggota", group: "Publik", url: "/register", width: 390, height: 844 },
  { name: "06-lupa-password", title: "Lupa password", group: "Publik", url: "/forgot-password", width: 390, height: 844 },
  { name: "07-verifikasi", title: "Verifikasi akun", group: "Publik", url: "/verify", width: 390, height: 844 },
  { name: "08-reset-password", title: "Reset password", group: "Publik", url: "/reset-password", width: 390, height: 844 },
  { name: "09-akses-ditolak", title: "Akses ditolak", group: "Publik", url: "/akses-ditolak", width: 390, height: 844 },
  { name: "10-pindai", title: "Pindai buku", group: "Anggota", url: "/scan", width: 390, height: 844, role: "andi" },
  { name: "11-pindai-pratinjau", title: "Pindai - pratinjau buku", group: "Anggota", url: "/scan", width: 390, height: 844, role: "andi", action: "scanPreview" },
  { name: "12-pinjaman-saya", title: "Pinjaman saya", group: "Anggota", url: "/my-loans", width: 390, height: 844, role: "dewi" },
  { name: "13-pinjaman-saya-dialog-perpanjang", title: "Pinjaman saya - dialog perpanjang", group: "Anggota", url: "/my-loans", width: 390, height: 844, role: "dewi", action: "openRenew" },
  { name: "14-pinjaman-saya-riwayat", title: "Pinjaman saya - riwayat", group: "Anggota", url: "/my-loans?tab=history", width: 390, height: 844, role: "rina" },
  { name: "15-pinjaman-saya-denda", title: "Pinjaman saya - denda", group: "Anggota", url: "/my-loans?tab=fines", width: 390, height: 844, role: "rina" },
  { name: "16-reservasi-saya", title: "Reservasi saya", group: "Anggota", url: "/my-reservations", width: 390, height: 844, role: "rina" },
  { name: "17-reservasi-saya-riwayat", title: "Reservasi saya - riwayat", group: "Anggota", url: "/my-reservations?tab=history", width: 390, height: 844, role: "rina" },
  { name: "18-admin-dashboard", title: "Dashboard", group: "Petugas dan admin", url: "/admin/dashboard", width: 1280, height: 900, role: "admin" },
  { name: "19-admin-pengembalian", title: "Pengembalian", group: "Petugas dan admin", url: "/admin/return", width: 1280, height: 900, role: "admin" },
  { name: "20-admin-pinjaman", title: "Pantau pinjaman", group: "Petugas dan admin", url: "/admin/loans", width: 1280, height: 900, role: "admin" },
  { name: "21-admin-pinjaman-detail", title: "Pantau pinjaman - detail", group: "Petugas dan admin", url: `/admin/loans?detail=${LOAN_ID}`, width: 1280, height: 900, role: "admin" },
  { name: "22-admin-denda", title: "Kelola denda", group: "Petugas dan admin", url: "/admin/fines", width: 1280, height: 900, role: "admin" },
  { name: "23-admin-denda-dialog-bayar", title: "Kelola denda - dialog bayar", group: "Petugas dan admin", url: "/admin/fines", width: 1280, height: 900, role: "admin", action: "openPayFine" },
  { name: "24-admin-koleksi", title: "Koleksi", group: "Petugas dan admin", url: "/admin/books", width: 1280, height: 900, role: "admin" },
  { name: "25-admin-koleksi-detail", title: "Koleksi - detail judul", group: "Petugas dan admin", url: `/admin/books/${BOOK_ID}`, width: 1280, height: 900, role: "admin" },
  { name: "26-admin-koleksi-tambah", title: "Koleksi - tambah judul", group: "Petugas dan admin", url: "/admin/books/new", width: 1280, height: 900, role: "admin" },
  { name: "27-admin-koleksi-ubah", title: "Koleksi - ubah judul", group: "Petugas dan admin", url: `/admin/books/${BOOK_ID}/edit`, width: 1280, height: 900, role: "admin" },
  { name: "28-admin-cetak-qr", title: "Cetak QR eksemplar", group: "Petugas dan admin", url: "/admin/qr-print", width: 1280, height: 900, role: "admin" },
  { name: "29-admin-kelola-akun", title: "Kelola akun", group: "Petugas dan admin", url: "/admin/users", width: 1280, height: 900, role: "admin" },
  { name: "30-admin-kelola-akun-dialog-tambah", title: "Kelola akun - dialog tambah petugas", group: "Petugas dan admin", url: "/admin/users", width: 1280, height: 900, role: "admin", action: "openCreateUser" },
];

const MOBILE = { width: 390, height: 844 };

const memberMobileSnapshots = [
  { name: "01-beranda", title: "Beranda", group: "Umum", url: "/", ...MOBILE },
  { name: "02-katalog", title: "Katalog buku", group: "Umum", url: "/books", ...MOBILE, role: "dewi" },
  { name: "03-katalog-filter", title: "Katalog - filter aktif", group: "Umum", url: "/books?q=basis", ...MOBILE, role: "dewi" },
  { name: "04-katalog-kosong", title: "Katalog - hasil kosong", group: "Umum", url: "/books?q=zzzz", ...MOBILE, role: "dewi" },
  { name: "05-detail-buku", title: "Detail buku", group: "Umum", url: `/books/${BOOK_ID}`, ...MOBILE, role: "dewi" },
  { name: "06-masuk", title: "Masuk", group: "Umum", url: "/login", ...MOBILE },
  { name: "07-daftar", title: "Daftar anggota", group: "Umum", url: "/register", ...MOBILE },
  { name: "08-lupa-password", title: "Lupa password", group: "Umum", url: "/forgot-password", ...MOBILE },
  { name: "09-verifikasi", title: "Verifikasi akun", group: "Umum", url: "/verify", ...MOBILE },
  { name: "10-reset-password", title: "Reset password", group: "Umum", url: "/reset-password", ...MOBILE },
  { name: "11-akses-ditolak", title: "Akses ditolak", group: "Umum", url: "/akses-ditolak", ...MOBILE, role: "dewi" },
  { name: "12-pindai", title: "Pindai buku", group: "Anggota", url: "/scan", ...MOBILE, role: "andi" },
  { name: "13-pindai-pratinjau", title: "Pindai - pratinjau bisa dipinjam", group: "Anggota", url: "/scan", ...MOBILE, role: "andi", action: "scanPreview" },
  { name: "14-pindai-diblokir", title: "Pindai - pratinjau diblokir", group: "Anggota", url: "/scan", ...MOBILE, role: "rina", action: "scanPreview" },
  { name: "15-pinjaman-saya", title: "Pinjaman saya", group: "Anggota", url: "/my-loans", ...MOBILE, role: "dewi" },
  { name: "16-pinjaman-saya-dialog-perpanjang", title: "Pinjaman saya - dialog perpanjang", group: "Anggota", url: "/my-loans", ...MOBILE, role: "dewi", action: "openRenew" },
  { name: "17-pinjaman-saya-riwayat", title: "Pinjaman saya - riwayat", group: "Anggota", url: "/my-loans?tab=history", ...MOBILE, role: "rina" },
  { name: "18-pinjaman-saya-denda", title: "Pinjaman saya - denda", group: "Anggota", url: "/my-loans?tab=fines", ...MOBILE, role: "rina" },
  { name: "19-pinjaman-saya-kosong", title: "Pinjaman saya - kosong", group: "Anggota", url: "/my-loans", ...MOBILE, role: "eko" },
  { name: "20-reservasi-saya-siap", title: "Reservasi saya - siap diambil", group: "Anggota", url: "/my-reservations", ...MOBILE, role: "rina" },
  { name: "21-reservasi-saya-menunggu", title: "Reservasi saya - menunggu", group: "Anggota", url: "/my-reservations", ...MOBILE, role: "dewi" },
  { name: "22-reservasi-saya-dialog-batal", title: "Reservasi saya - dialog batalkan", group: "Anggota", url: "/my-reservations", ...MOBILE, role: "dewi", action: "openCancelReservation" },
  { name: "23-reservasi-saya-riwayat", title: "Reservasi saya - riwayat", group: "Anggota", url: "/my-reservations?tab=history", ...MOBILE, role: "siti" },
  { name: "24-reservasi-saya-kosong", title: "Reservasi saya - kosong", group: "Anggota", url: "/my-reservations", ...MOBILE, role: "eko" },
];

const ACTIONS = {
  scanPreview: () => `(() => {
    const input = document.querySelector('#manual-code');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, '${AVAILABLE_CODE}');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(() => {
      const button = [...document.querySelectorAll('button[type="submit"]')].find((b) => b.textContent.trim() === 'Cek');
      button?.click();
    }, 150);
  })()`,
  openRenew: () => `(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Perpanjang' && !b.disabled);
    button?.click();
  })()`,
  openPayFine: () => `(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Tandai Lunas' && !b.disabled);
    button?.click();
  })()`,
  openCreateUser: () => `(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Tambah Petugas');
    button?.click();
  })()`,
  openCancelReservation: () => `(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Batalkan' && !b.disabled);
    button?.click();
  })()`,
};

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--user-data-dir=/tmp/libscan-snapshot-chrome",
  "about:blank",
]);

let ws;
let nextId = 1;
const pending = new Map();

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, {
      resolve,
      reject,
      timer: setTimeout(() => {
        pending.delete(id);
        reject(new Error(`timeout ${method}`));
      }, 30000),
    });
  });
}

function evaluate(expression) {
  return send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }).then(
    (result) => {
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      }
      return result.result.value;
    },
  );
}

const mimeByExt = {
  woff2: "font/woff2",
  woff: "font/woff",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  gif: "image/gif",
  webp: "image/webp",
};

async function fetchDataUri(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`fetch ${url} -> ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = new URL(url).pathname.split(".").pop()?.toLowerCase() ?? "";
  const mime = mimeByExt[ext] ?? "application/octet-stream";
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

async function inlineCss(hrefs) {
  const chunks = [];
  for (const href of hrefs) {
    const cssUrl = new URL(href, BASE).toString();
    let css = await (await fetch(cssUrl)).text();
    const urlRefs = [...new Set([...css.matchAll(/url\((["']?)([^"')]+)\1\)/g)].map((m) => m[2]))];
    for (const ref of urlRefs) {
      if (ref.startsWith("data:")) continue;
      const resolved = new URL(ref, cssUrl).toString();
      const dataUri = await fetchDataUri(resolved);
      css = css.replaceAll(ref, dataUri);
    }
    chunks.push(css);
  }
  return chunks.join("\n");
}

async function inlineImages(html) {
  const refs = [...new Set([...html.matchAll(/<img[^>]+src="(\/[^"]+)"/g)].map((m) => m[1]))];
  let result = html;
  for (const ref of refs) {
    const decoded = ref.replaceAll("&amp;", "&");
    const dataUri = await fetchDataUri(new URL(decoded, BASE).toString());
    result = result.replaceAll(`src="${ref}"`, `src="${dataUri}"`);
  }
  return result;
}

function injectDialogOverlay(html) {
  if (!/<dialog[^>]*\bopen\b/i.test(html)) return html;
  const style = `<style>dialog[open]{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100;margin:0;max-height:85vh;overflow:auto}dialog[open]::backdrop{background:rgba(26,18,22,.45)}</style>`;
  let result = html.replace("</head>", `${style}</head>`);
  result = result.replace(
    /<dialog([^>]*\bopen\b[^>]*)>/i,
    '<div style="position:fixed;inset:0;z-index:99;background:rgba(26,18,22,.45)"></div><dialog$1>',
  );
  return result;
}

async function waitForPage() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const state = await evaluate(`JSON.stringify({
      ready: document.readyState,
      text: document.body ? document.body.innerText.trim().length : 0,
    })`);
    const data = JSON.parse(state);
    if (data.ready === "complete" && data.text > 40) return;
    await sleep(250);
  }
}

async function main() {
  await loadSnapshotContext();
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
      const entry = pending.get(message.id);
      pending.delete(message.id);
      clearTimeout(entry.timer);
      if (message.error) entry.reject(new Error(JSON.stringify(message.error)));
      else entry.resolve(message.result);
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");

  await captureSet(snapshots, OUT, {
    title: "LibScan UI Snapshots",
    subtitle:
      "Snapshot HTML mandiri (CSS, font, dan gambar sudah di-inline). Buka file lalu impor ke Figma lewat ekstensi Figma atau plugin html.to.design.",
    extra: '    <p><a href="mobile-anggota/index.html">Buka versi HP khusus anggota (390x844) &rarr;</a></p>',
  });

  await captureSet(memberMobileSnapshots, path.join(OUT, "mobile-anggota"), {
    title: "LibScan UI Snapshots - Anggota (HP)",
    subtitle:
      "Versi HP (390x844) untuk semua layar anggota: katalog, pindai, pinjaman, reservasi, dan auth. CSS, font, dan gambar sudah di-inline.",
    extra: '    <p><a href="../index.html">&larr; Kembali ke daftar semua snapshot</a></p>',
  });

  ws.close();
  chrome.kill();
}

async function captureSet(list, outDir, meta) {
  fs.mkdirSync(outDir, { recursive: true });

  for (const snapshot of list) {
    await send("Network.clearBrowserCookies");
    const token = snapshot.role ? tokens[snapshot.role] : null;
    if (token) {
      await send("Network.setCookie", {
        name: "libscan_session",
        value: token,
        domain: "localhost",
        path: "/",
      });
    }

    await send("Emulation.setDeviceMetricsOverride", {
      width: snapshot.width,
      height: snapshot.height,
      deviceScaleFactor: 2,
      mobile: snapshot.width < 700,
    });

    await send("Page.navigate", { url: `${BASE}${snapshot.url}` });
    await sleep(600);
    await waitForPage();

    if (snapshot.action) {
      await evaluate(ACTIONS[snapshot.action]());
      await sleep(1800);
    }

    const info = await evaluate(`(() => {
      const stylesheetHrefs = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .map((link) => link.getAttribute('href'))
        .filter(Boolean);
      document
        .querySelectorAll('nextjs-portal, [data-nextjs-toast], #__next-build-watcher, script, link[rel="preload"], link[rel="icon"], link[rel="apple-touch-icon"], link[rel="stylesheet"]')
        .forEach((el) => el.remove());
      document.querySelectorAll('div[hidden][id^="S:"]').forEach((el) => el.remove());
      document.querySelectorAll('img[srcset]').forEach((img) => img.removeAttribute('srcset'));
      return JSON.stringify({ stylesheetHrefs, html: document.documentElement.outerHTML });
    })()`);
    const data = JSON.parse(info);

    const css = await inlineCss(data.stylesheetHrefs);
    let html = data.html.replace("</head>", `<style>${css}</style></head>`);
    html = await inlineImages(html);
    html = injectDialogOverlay(html);
    html = `<!DOCTYPE html>\n<!-- LibScan UI snapshot: ${snapshot.title} -->\n${html}\n`;

    const file = path.join(outDir, `${snapshot.name}.html`);
    fs.writeFileSync(file, html);
    console.log(`${path.relative(OUT, file)}  (${(html.length / 1024).toFixed(0)} KB)`);
  }

  const groups = [...new Set(list.map((s) => s.group))];
  const items = groups
    .map((group) => {
      const cards = list
        .filter((s) => s.group === group)
        .map(
          (s) =>
            `      <li><a href="${s.name}.html">${s.title}</a><span>${s.name}.html</span></li>`,
        )
        .join("\n");
      return `    <section>\n      <h2>${group}</h2>\n      <ul>\n${cards}\n      </ul>\n    </section>`;
    })
    .join("\n");

  const index = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 32px; background: #f7f4f2; color: #1a1216; }
  h1 { margin: 0 0 4px; font-size: 24px; }
  p { margin: 0 0 24px; color: #6b5f63; font-size: 14px; }
  section { margin-bottom: 24px; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .04em; color: #6b5f63; margin: 0 0 8px; }
  ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
  li { background: #fff; border: 1px solid #e7e0dc; border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 8px; font-size: 14px; }
  a { color: #941033; font-weight: 600; text-decoration: none; }
  a:hover { text-decoration: underline; }
  span { color: #6b5f63; font-size: 12px; }
</style>
</head>
<body>
  <h1>${meta.title}</h1>
  <p>${meta.subtitle}</p>
${meta.extra ?? ""}
${items}
</body>
</html>
`;
  fs.writeFileSync(path.join(outDir, "index.html"), index);
  console.log(`\nSelesai: ${list.length} snapshot di ${outDir}`);
}

main().catch((error) => {
  console.error("snapshot gagal:", error.message);
  ws?.close();
  chrome.kill();
  process.exit(1);
});
