// Baut index.html aus content/ (Inhalte) und site/ (Vorlagen).
import { readdir, readFile, writeFile } from "node:fs/promises";
import { inspect } from "node:util";
import * as content from "../content/index.js";
import { page } from "../site/page.js";

const file = (path) => new URL(`../${path}`, import.meta.url);
// Unter Windows stellt Git die Zeilenenden um, verglichen wird immer mit \n.
export const read = async (path) => (await readFile(file(path), "utf8")).replaceAll("\r\n", "\n");

// Die neuesten Commits je Repository, aus dem Schnappschuss von tools/fetch-github.mjs
const snapshot = JSON.parse(await read("data/github.json"));
const recent = {};
for (const commit of snapshot.recent) {
  const list = recent[commit.repo] ??= [];
  if (list.length < 3 && commit.url.startsWith("https://github.com/")) list.push(commit);
}

// Ergebnisse der Fun Facts. Die Ausdrücke kommen aus content/facts.js.
const facts = content.facts.map((f) => ({ ...f, result: inspect(Function(`return ${f.code}`)()) }));

// Alle Skripte und Stile in diesen Ordnern
const list = async (...folders) => (await Promise.all(folders.map(async (dir) => (await readdir(file(dir), { recursive: true })).filter((f) => /\.(m?js|css)$/.test(f)).map((f) => `${dir}/${f}`.replaceAll("\\", "/")).sort()))).flat();

// Diese Seite in Zahlen
const lines = async (...folders) => (await Promise.all((await list(...folders)).map(read))).join("").split("\n").length - 1;
const pkg = JSON.parse(await read("package.json"));
const numbers = [
  ["Zeilen JavaScript im Browser", await lines("js")],
  ["Zeilen CSS", await lines("css")],
  ["Zeilen Inhalt, Vorlagen und Werkzeuge", await lines("content", "site", "tools")],
  ["Installierte Pakete", Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).length],
];

const modules = (await list("js", "content")).filter((path) => path !== "js/theme.js");
const icon = `data:image/svg+xml,${encodeURIComponent((await read("assets/favicon.svg")).trim())}`;

export const output = page({ ...content, modules, icon, facts, numbers, recent, days: Object.entries(snapshot.days) }).toString().replace(/[ \t]+$/gm, "").replace(/\n{2,}/g, "\n");

if (process.argv[1]?.endsWith("build.mjs")) await writeFile(file("index.html"), output);
