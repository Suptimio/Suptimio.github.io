import * as content from "../../content/index.js";
import { distance } from "./distance.js";
import { dots } from "./dots.js";
import { period } from "./period.js";
import { createSearch, entriesFrom } from "./search.js";
import { createSwarm, stepSwarm } from "./swarm.js";

// Prüfungen, die überall laufen: vor jeder Veröffentlichung (tools/check.mjs) und auf Knopfdruck im Browser.
const check = (ok, message) => { if (!ok) throw new Error(message); };
const same = (actual, expected) => check(JSON.stringify(actual) === JSON.stringify(expected), `erwartet ${JSON.stringify(expected)}, bekommen ${JSON.stringify(actual)}`);

const find = createSearch(entriesFrom(content, period));
const first = (query) => find(query)[0]?.title;
// Zufall, der jedes Mal gleich ausfällt, sonst ist ein Fehler nicht wiederholbar.
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function flock() {
  const swarm = createSwarm(200, { x: 300, y: 300, spread: 200, slow: 1, fast: 3, room: 14, random: seeded(5) });
  const fly = (steps, scare) => { for (let i = 0; i < steps; i += 1) stepSwarm(swarm, { dt: 1, home: { x: 300, y: 300, rx: 150, ry: 150 }, scare, calm: [] }); };
  const within = (reach) => swarm.x.filter((x, i) => Math.hypot(x - 300, swarm.y[i] - 300) < reach).length;
  return { fly, within };
}

export const tests = [
  ["Suche findet Wörter trotz Tippfehler", () => { same(first("tpyescript"), "TypeScript"); same(first("java"), "Java"); }],
  ["Suche versteht ae statt ä", () => same(first("rumaenisch"), "Rumänisch (B1)")],
  ["Suche findet Bausteine und die Fallstudie", () => { same(first("parser"), "Parser"); check(find("performance").some((hit) => hit.group === "Fallstudie"), "Fallstudie fehlt"); }],
  ["Suche erfindet keine Treffer", () => same(find("xyzzy"), [])],
  ["Editierdistanz zählt Vertauschen als einen Fehler", () => { same(distance("javascirpt", "javascript"), 1); same(distance("kitten", "sitting"), 3); same(distance("", "git"), 3); }],
  ["Zeiträume werden richtig geschrieben", () => { same(period({ from: "2026-03", to: "2026-08" }), "03/2026 bis 08/2026"); same(period({ from: "2024-09" }), "seit 09/2024"); }],
  ["Kein Punkt liegt auf einem anderen", () => { for (const up of [true, false]) same(new Set(dots(483, up).map(({ x, y }) => `${x} ${y}`)).size, 483); }],
  ["Züge halten nur an Stationen, die es gibt", () => {
    for (const [id, { modules, flow }] of Object.entries(content.systems)) {
      for (const { at } of flow.steps) check(modules.some((m) => m.id === at && m.row === 1), `${id}: ${at} liegt nicht an der Strecke`);
    }
  }],
  ["Jede Kenntnis verweist auf echte Projekte", () => {
    const known = [...content.projects, ...content.stations].map((x) => x.id);
    for (const { name, in: used = [] } of content.skills.flatMap((s) => s.items)) for (const id of used) check(known.includes(id), `${name}: ${id} gibt es nicht`);
  }],
  ["Schwarm bleibt zusammen", () => { const { fly, within } = flock(); fly(600, []); same(within(600), 200); }],
  ["Schwarm weicht dem Zeiger aus", () => { const { fly, within } = flock(); fly(600, []); fly(200, [{ x: 300, y: 300, reach: 160, force: 1 }]); check(within(80) < 5, `${within(80)} Punkte sitzen noch unter dem Zeiger`); }],
];
