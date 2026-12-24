import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(site, "assets");
const BASE = process.env.BASE_URL || "http://127.0.0.1:8080/";
const PORT = 9400 + Math.floor(Math.random() * 400);

const wide = { width: 1280, height: 800, deviceScaleFactor: 1.5 };
const phone = { width: 390, height: 780, deviceScaleFactor: 2 };
const kite = (id, hash, wait = 4000) => ({
  id, path: "demos/kite/index.html", size: phone, wait,
  before: `localStorage.setItem('tosAccepted','true'); sessionStorage.setItem('introPlayed','true'); location.hash = '${hash}';`,
});
const website = (theme) => ({ id: `website-${theme}.webp`, path: "index.html", size: wide, wait: 6000, before: `localStorage.setItem("theme", "${theme}")` });
const scrollTo = (heading) => `[...document.querySelectorAll("span")].find((e) => !e.children.length && e.textContent.startsWith("${heading}")).scrollIntoView()`;
const click = (selector) => `document.querySelector("${selector}").click()`;
const skipDialog = `(async () => { for (let i = 0; i < 80 && !document.querySelector("#screen-hub.active"); i++) { document.querySelector("#dialogue").click(); await new Promise((r) => setTimeout(r, 40)); } })()`;
// after: Befehle, die nacheinander in der geladenen Seite laufen, mit je 1,5 Sekunden Pause.
const SHOTS = [
  { id: "viewlive-light.webp", path: "demos/viewlive/index.html#theme=light", size: wide, wait: 4000 },
  { id: "viewlive-dark.webp", path: "demos/viewlive/index.html#theme=dark", size: wide, wait: 4000 },
  { id: "blackout.webp", path: "demos/blackout/index.html", size: wide, wait: 2500 },
  { id: "viewlive-tabelle.webp", path: "demos/viewlive/index.html#theme=light", size: wide, wait: 3000, after: [scrollTo("Tabellen")] },
  { id: "viewlive-mathe.webp", path: "demos/viewlive/index.html#theme=dark", size: wide, wait: 3000, after: [scrollTo("Mathe")] },
  { id: "blackout-karte.webp", path: "demos/blackout/index.html", size: wide, wait: 2500, after: [click("#screen-title button"), click("#intro-skip"), skipDialog, "0", "0"] },
  kite("kite.webp", "#/play/13", 5000),
  kite("kite-bibliothek.webp", "#/library"),
  kite("kite-wissen.webp", "#/knowledge"),
  website("dark"),
  website("light"),
  { id: "share.jpg", path: "index.html", size: { width: 1200, height: 630, deviceScaleFactor: 1 }, wait: 5000, after: ['document.querySelector(".tools").hidden = true'] },
];
const ONLY = process.argv.slice(2);

const CANDIDATES = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browserPath = CANDIDATES.find((p) => existsSync(p));
  if (!browserPath) throw new Error("Kein Edge/Chrome gefunden. Pfad per BROWSER=… angeben.");
  try { await fetch(BASE); } catch { throw new Error(`${BASE} ist nicht erreichbar. Läuft "npm run dev"?`); }

  const profile = await mkdtemp(join(tmpdir(), "previews-"));
  const browser = spawn(browserPath, [
    "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    "--no-first-run", "--disable-extensions", "--hide-scrollbars", "--mute-audio",
    "--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
  ], { stdio: "ignore" });

  try {
    let wsUrl;
    for (let i = 0; i < 60 && !wsUrl; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
        wsUrl = list.find((t) => t.type === "page")?.webSocketDebuggerUrl;
      } catch { }
      if (!wsUrl) await sleep(200);
    }
    if (!wsUrl) throw new Error("Browser hat nicht geantwortet.");

    const ws = new WebSocket(wsUrl);
    await new Promise((ok, fail) => { ws.addEventListener("open", ok); ws.addEventListener("error", fail); });
    let id = 0;
    const pending = new Map();
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    });
    const send = (method, params = {}) => new Promise((ok) => {
      const msg = { id: ++id, method, params };
      pending.set(msg.id, ok);
      ws.send(JSON.stringify(msg));
    });

    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await mkdir(OUT, { recursive: true });

    for (const shot of SHOTS.filter((s) => !ONLY.length || ONLY.includes(s.id))) {
      await send("Emulation.setDeviceMetricsOverride", { ...shot.size, mobile: false });
      const url = new URL(shot.path, BASE).href;
      await send("Page.navigate", { url: "about:blank" });
      await send("Page.navigate", { url });
      await sleep(1500);
      if (shot.before) {
        await send("Runtime.evaluate", { expression: shot.before });
        await send("Page.reload");
      }
      await sleep(shot.wait);
      for (const expression of shot.after ?? []) {
        await send("Runtime.evaluate", { expression });
        await sleep(1500);
      }
      const result = await send("Page.captureScreenshot", shot.id.endsWith(".jpg") ? { format: "jpeg", quality: 84 } : { format: "webp", quality: 82 });
      if (!result.result?.data) throw new Error(`Screenshot fehlgeschlagen: ${shot.id}`);
      const file = join(OUT, shot.id);
      await writeFile(file, Buffer.from(result.result.data, "base64"));
      console.log(`✓ ${shot.id} → assets/${shot.id}`);
    }
    ws.close();
  } finally {
    browser.kill();
    await sleep(500);
    await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
