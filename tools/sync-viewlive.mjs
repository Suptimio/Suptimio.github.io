import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "..");
const repo = resolve(
  process.argv[2] || process.env.VIEWLIVE_DIR || join(site, "..", "..", "Projekte Praxissemester", "project-21-10-2026", "Viewlive"),
);
const source = join(repo, "dist", "webview");
const target = join(site, "demos", "viewlive");

const CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; frame-src 'self'; " +
  "object-src 'none'; base-uri 'self'; form-action 'none'";

async function exists(path) {
  try { await stat(path); return true; } catch { return false; }
}

async function main() {
  if (!(await exists(join(source, "index.html")))) {
    throw new Error(`Kein Build gefunden unter ${source}\n→ im ViewLive-Repo zuerst "pnpm run build:webview" ausführen.`);
  }
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  await cp(source, target, { recursive: true });

  for (const file of ["LICENSE.md", "THIRD_PARTY_NOTICES.md"]) {
    if (await exists(join(repo, file))) {
      await cp(join(repo, file), join(target, file));
      await cp(join(repo, file), join(target, file.replace(/\.md$/, ".txt")));
    } else {
      console.warn(`Warnung: ${file} fehlt im ViewLive-Repo – Lizenzhinweise prüfen!`);
    }
  }
  for (const file of ["web-shim.js", "web-theme.css", "sample.md", "autoplay.js"]) {
    await cp(join(here, "viewlive-web", file), join(target, file));
  }

  let html = await readFile(join(target, "index.html"), "utf8");
  if (!html.includes("<head>") || !html.includes("</body>")) throw new Error("Unerwartetes index.html-Format.");
  const inject = `\n  <meta http-equiv="Content-Security-Policy" content="${CSP}">\n  <meta name="referrer" content="no-referrer">\n  <link rel="stylesheet" href="./web-theme.css">`;
  const charset = html.match(/<meta charset="[^"]*"\s*\/?>/i);
  html = (charset ? html.replace(charset[0], `${charset[0]}${inject}`) : html.replace("<head>", `<head>${inject}`))
    .replace("</body>", `  <script src="./web-shim.js"></script>\n  <script src="./autoplay.js"></script>\n</body>`)
    .replace("<title>ViewLive Markdown</title>", "<title>ViewLive · Web-Demo</title>");
  await writeFile(join(target, "index.html"), html);

  console.log(`ViewLive-Demo aktualisiert: ${target}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
