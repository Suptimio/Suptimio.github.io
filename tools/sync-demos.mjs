import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "..");
const index = resolve(site, "..", "..");
const mint = join(index, "SEB", "Mint Games");

const CSP_BASE =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'none'; worker-src 'none'; " +
  "object-src 'none'; base-uri 'self'; form-action 'none'";

const SKIP_NAMES = new Set([".git", ".gitlab-ci.yml", ".gitignore", "node_modules", "test", "tests", "LOESUNGEN.md", "README.md", ".DS_Store", "Thumbs.db"]);

const BLACKOUT_NOTICE = [
  "BLACKOUT – Neustart im Cyberspace",
  "Online-MINT-Rätselspiel, entstanden im Kurs „MINT-Spiele entwickeln“ an der Hochschule Heilbronn (WS 2026/27).",
  "",
  "Autoren: Kevin Ganske & Lukas Alischer",
  "Lizenz: Es ist (noch) keine Open-Source-Lizenz festgelegt; alle Rechte liegen bei den Autoren.",
  "Grafiken und Klänge werden im Code erzeugt (SVG, Canvas, Web Audio API). Es gibt keine Fremd-Assets.",
  "Das Projekt-Canvas basiert auf der Vorlage „The Project Canvas“ von Over the Fence (CC BY-SA 4.0).",
  "",
  "Änderungen für die Web-Demo im Portfolio:",
  "- index.html: Content-Security-Policy und sandbox-storage.js ergänzt",
];

const DEMOS = {
  blackout: {
    source: process.env.BLACKOUT_DIR || join(mint, "Blackout Game"),
    include: ["index.html", "css", "js", "img"],
    notice: BLACKOUT_NOTICE,
    extras: blackoutMaterial,
  },
  "blackout-minigames": {
    source: process.env.BLACKOUT_REPO_DIR ? join(process.env.BLACKOUT_REPO_DIR, "Blackout Demo") : join(mint, "Blackout Repo", "Blackout Demo"),
    include: ["index.html", "css", "js", "img"],
    notice: [...BLACKOUT_NOTICE.slice(0, 7), "", "Diese Version enthält die fünf Rätsel einzeln (Minigame-Auswahl)."],
  },
  kite: {
    source: process.env.KITE_DIR || join(index, "SEB", "Labor", "team-03"),
    include: ["index.html", "js", "styles", "Assets"],
    licenses: {
      dir: process.env.KITE_LICENSE_DIR || join(index, "SEB", "Labor", "Kite"),
      files: ["LICENSE_ASSETS.txt", "LICENSE_SOFTWARE.txt"],
    },
    notice: [
      "KITE – Visual Novels (Web-App)",
      "",
      "Web-App: internationales Studierendenteam im Software-Engineering-Labor (SS 2026), Hochschule Heilbronn.",
      "",
      "Inhalte (Texte, Novels, Bilder, Audio):",
      "  © 2025 Hochschule Heilbronn / Lab for Social Informatics, Projekt „KITE“,",
      "  gefördert durch das BMBFSFJ (2023–2025).",
      "  Lizenz: Creative Commons Namensnennung – Weitergabe unter gleichen Bedingungen 4.0 (CC BY-SA 4.0)",
      "  https://creativecommons.org/licenses/by-sa/4.0/deed.de",
      "  Vollständiger Lizenz- und Urheberhinweis: LICENSE_ASSETS.txt",
      "  Software des ursprünglichen KITE-Projekts: MIT-Lizenz (siehe LICENSE_SOFTWARE.txt)",
      "",
      "Schrift: Lato von Łukasz Dziedzic, SIL Open Font License 1.1 (https://openfontlicense.org)",
      "",
      "Änderungen für die Web-Demo im Portfolio (nur in dieser Kopie, das Original-Repo bleibt unverändert):",
      "- index.html: Content-Security-Policy und sandbox-storage.js ergänzt",
      "- Bildpfade \"../Assets/…\" → \"./Assets/…\", weil die Demo in einem Unterordner liegt",
      "- Fehlende Lato-Schnitte (Light, Bold, Italic …) zeigen auf Lato-Regular",
      "- Inhalte (Texte, Bilder, Audio, Novels) sind unverändert.",
    ],
    patch: kitePatch,
  },
};

const walkFiles = async (dir, ext) => {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkFiles(full, ext)));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
};

async function kitePatch(target) {
  let jsFixes = 0;
  for (const file of await walkFiles(join(target, "js"), ".js")) {
    const src = await readFile(file, "utf8");
    const next = src.replace(/(['"`(])\.\.\/Assets\//g, (_, q) => { jsFixes++; return `${q}./Assets/`; });
    if (next !== src) await writeFile(file, next);
  }

  let fontFixes = 0;
  for (const file of await walkFiles(join(target, "styles"), ".css")) {
    if (basename(file) === "tailwind.css") continue;
    const src = await readFile(file, "utf8");
    let next = src;
    for (const [, ref] of src.matchAll(/url\(["']?([^"')]+\.(?:ttf|woff2?|otf))["']?\)/g)) {
      if (await exists(resolve(dirname(file), ref))) continue;
      const folder = dirname(ref);
      const candidates = (await readdir(resolve(dirname(file), folder)).catch(() => [])).filter((f) => /\.(ttf|woff2?|otf)$/.test(f));
      const fallback = candidates.find((f) => /regular/i.test(f)) || candidates[0];
      if (!fallback) continue;
      next = next.split(ref).join(`${folder}/${fallback}`);
      fontFixes++;
    }
    if (next !== src) await writeFile(file, next);
  }

  const missing = new Set();
  for (const file of await walkFiles(join(target, "js"), ".js")) {
    const src = await readFile(file, "utf8");
    for (const [, path] of src.matchAll(/['"`]((?:\.\.?\/)+Assets\/[^'"`$\n]+?)['"`]/g)) {
      const base = path.startsWith("./") ? target : dirname(file);
      if (!(await exists(resolve(base, path)))) missing.add(path);
    }
  }
  console.log(`[kite] ${jsFixes} Bildpfade repariert, ${fontFixes} fehlende Schriftschnitte umgeleitet`);
  if (missing.size) console.warn(`[kite] Achtung, ${missing.size} Dateien fehlen im Repo:\n  ${[...missing].slice(0, 20).join("\n  ")}`);
}

async function exists(path) {
  try { await stat(path); return true; } catch { return false; }
}

const esc = (str) => str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function inline(text) {
  return esc(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
}
function markdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (/^```/.test(line)) {
      const code = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) { out.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`); i++; continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
    if (/^\|/.test(line) && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const cells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const body = [];
      while (i < lines.length && /^\|/.test(lines[i])) body.push(cells(lines[i++]));
      out.push(`<div class="table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ""));
      out.push(`<${ordered ? "ol" : "ul"}>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\||>|\s*([-*]|\d+\.)\s+|-{3,}\s*$)/.test(lines[i])) para.push(lines[i++].trim());
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    else i++;
  }
  return out.join("\n");
}
function docPage(title, bodyHtml, warning = "") {
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="no-referrer">
  <meta name="robots" content="noindex">
  <link rel="icon" href="data:,">
  <title>${esc(title)}</title>
  <link rel="stylesheet" href="material.css">
</head>
<body>
  <main>
    ${warning ? `<p class="warning">${esc(warning)}</p>` : ""}
    ${bodyHtml}
  </main>
</body>
</html>
`;
}
const MATERIAL_CSS = `:root { color-scheme: dark; }
body { margin: 0; background: #05070b; color: #c9d4e5; font: 16px/1.65 ui-sans-serif, system-ui, "Segoe UI", sans-serif; }
main { max-width: 820px; margin: 0 auto; padding: 48px 22px 80px; }
h1, h2, h3, h4 { color: #e7edf7; line-height: 1.2; letter-spacing: -0.01em; }
h1 { font-size: 2.1rem; margin: 0 0 18px; }
h2 { margin-top: 40px; padding-top: 18px; border-top: 1px solid #1a2230; }
hr + h2 { margin-top: 0; padding-top: 0; border-top: 0; }
code { font-family: ui-monospace, Consolas, monospace; font-size: .9em; padding: .1em .4em; border-radius: 6px; background: #111723; color: #e7edf7; }
pre { overflow-x: auto; padding: 14px; border-radius: 12px; background: #0c1018; }
pre code { padding: 0; background: none; }
.table { overflow-x: auto; }
table { border-collapse: collapse; margin: 14px 0; min-width: 100%; font-size: .93rem; }
th, td { padding: 8px 12px; border: 1px solid #273246; text-align: left; vertical-align: top; }
th { background: #111723; color: #e7edf7; }
blockquote { margin: 16px 0; padding: 10px 16px; border-left: 3px solid #3d8bff; background: #0c1018; border-radius: 0 10px 10px 0; }
hr { border: 0; border-top: 1px solid #1a2230; margin: 32px 0; }
strong { color: #e7edf7; }
a { color: #7fb2ff; }
.warning { padding: 12px 16px; border-radius: 12px; background: #2a1d07; color: #fbbf24; border: 1px solid #5b4310; font-weight: 600; }
`;

async function blackoutMaterial(target) {
  const repo = process.env.BLACKOUT_REPO_DIR || join(mint, "Blackout Repo");
  const game = process.env.BLACKOUT_DIR || join(mint, "Blackout Game");
  const out = join(target, "material");
  await mkdir(join(out, "mockups"), { recursive: true });
  const copyIf = async (from, to) => {
    if (await exists(from)) await cp(from, to);
    else console.warn(`[blackout] fehlt (übersprungen): ${from}`);
  };
  await copyIf(join(repo, "BLACKOUT_Zwischenpraesentation.pdf"), join(out, "blackout-zwischenpraesentation.pdf"));
  await copyIf(join(repo, "Projekt Canvas Blackout Mint Games.pdf"), join(out, "blackout-projekt-canvas.pdf"));
  const mockDir = join(repo, "Mockups");
  if (await exists(mockDir)) {
    for (const file of await readdir(mockDir)) {
      if (!/\.png$/i.test(file)) continue;
      const slug = file.toLowerCase()
        .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
        .replace(/[^a-z0-9.]+/g, "-").replace(/-+/g, "-").replace(/^-|-(?=\.png$)/g, "");
      await cp(join(mockDir, file), join(out, "mockups", slug));
    }
  }
  await writeFile(join(out, "material.css"), MATERIAL_CSS);
  if (await exists(join(game, "README.md"))) {
    const md = await readFile(join(game, "README.md"), "utf8");
    await writeFile(join(out, "anleitung.html"), docPage("BLACKOUT – Dokumentation & Anleitung", markdown(md)));
  }
  if (await exists(join(game, "LOESUNGEN.md"))) {
    const md = await readFile(join(game, "LOESUNGEN.md"), "utf8");
    await writeFile(join(out, "loesungen.html"), docPage("BLACKOUT – Lösungen (Spoiler)", markdown(md), "Spoiler: Hier stehen alle Lösungen. Erst selbst probieren!"));
  }
}

async function sync(id) {
  const demo = DEMOS[id];
  const target = join(site, "demos", id);
  if (!(await exists(join(demo.source, "index.html")))) {
    throw new Error(`[${id}] Keine index.html unter ${demo.source}\n→ Pfad per Umgebungsvariable setzen (siehe Kopf dieser Datei).`);
  }

  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  for (const entry of demo.include) {
    const from = join(demo.source, entry);
    if (!(await exists(from))) { console.warn(`[${id}] übersprungen (fehlt): ${entry}`); continue; }
    await cp(from, join(target, entry), { recursive: true, filter: (src) => !SKIP_NAMES.has(basename(src)) });
  }

  if (demo.licenses) {
    for (const file of demo.licenses.files) {
      const from = join(demo.licenses.dir, file);
      if (await exists(from)) await cp(from, join(target, file));
      else console.warn(`[${id}] Warnung: ${file} fehlt unter ${demo.licenses.dir} – Lizenzhinweise prüfen!`);
    }
  }
  await writeFile(join(target, "NOTICE.txt"), "﻿" + demo.notice.join("\n") + "\n");
  await cp(join(here, "demo-web", "sandbox-storage.js"), join(target, "sandbox-storage.js"));
  if (demo.extras) await demo.extras(target);
  if (demo.patch) await demo.patch(target);

  const file = join(target, "index.html");
  let html = await readFile(file, "utf8");
  if (!/<head[^>]*>/i.test(html)) throw new Error(`[${id}] Unerwartetes index.html-Format (kein <head>).`);
  const inject =
    `\n    <meta http-equiv="Content-Security-Policy" content="${CSP_BASE}">` +
    `\n    <meta name="referrer" content="no-referrer">` +
    (/<link[^>]+rel=["'][^"']*icon/i.test(html) ? "" : `\n    <link rel="icon" href="data:,">`) +
    `\n    <script src="./sandbox-storage.js"></script>`;
  const charset = html.match(/<meta charset="[^"]*"\s*\/?>/i);
  html = charset ? html.replace(charset[0], `${charset[0]}${inject}`) : html.replace(/<head[^>]*>/i, (m) => `${m}${inject}`);
  await writeFile(file, html);

  console.log(`Demo aktualisiert: demos/${id}  (Quelle: ${demo.source})`);
}

const wanted = process.argv[2] ? [process.argv[2]] : Object.keys(DEMOS);
for (const id of wanted) {
  if (!DEMOS[id]) {
    console.error(`Unbekannte Demo „${id}“. Möglich: ${Object.keys(DEMOS).join(", ")}`);
    process.exitCode = 1;
    continue;
  }
  try {
    await sync(id);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
