import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SKIP = new Set(["demos", "tools", "node_modules", ".git", ".github"]);
const EXT = new Set([".html", ".js", ".css", ".json"]);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (EXT.has(extname(entry.name))) yield path;
  }
}

let count = 0;
for await (const file of walk(root)) {
  const lines = (await readFile(file, "utf8")).split("\n");
  lines.forEach((line, i) => {
    if (!line.includes("PLATZHALTER")) return;
    count++;
    console.log(`${relative(root, file)}:${i + 1}  ${line.trim().slice(0, 140)}`);
  });
}
console.log(`\n${count} Stellen mit PLATZHALTER gefunden.`);
