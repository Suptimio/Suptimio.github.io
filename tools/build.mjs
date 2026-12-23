// Baut index.html aus content/ (Inhalte) und site/ (Vorlagen).
import { readdir, readFile, writeFile } from "node:fs/promises";
import * as content from "../content/index.js";
import { page } from "../site/page.js";

const file = (path) => new URL(`../${path}`, import.meta.url);
// Unter Windows stellt Git die Zeilenenden um, verglichen wird immer mit \n.
export const read = async (path) => (await readFile(file(path), "utf8")).replaceAll("\r\n", "\n");

// Die neuesten Commits je Repository, aus dem Schnappschuss von tools/fetch-github.mjs
const recent = {};
for (const commit of JSON.parse(await read("data/github.json")).recent) {
  const list = recent[commit.repo] ??= [];
  if (list.length < 3 && commit.url.startsWith("https://github.com/")) list.push(commit);
}

// Alle Skripte, die der Browser braucht
const list = async (dir) => (await readdir(file(dir), { recursive: true })).filter((f) => f.endsWith(".js")).map((f) => `${dir}/${f}`.replaceAll("\\", "/")).sort();
const modules = [...await list("js"), ...await list("content")].filter((path) => path !== "js/theme.js");
const icon = `data:image/svg+xml,${encodeURIComponent((await read("assets/favicon.svg")).trim())}`;

export const output = page({ ...content, modules, icon, recent }).toString().replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");

if (process.argv[1]?.endsWith("build.mjs")) await writeFile(file("index.html"), output);
