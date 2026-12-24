import { profile } from "../data/profile.js";
import { categories, projects, statusLabels } from "../data/projects.js";
import { initActivity } from "./activity.js";
import { initAutomation } from "./automation.js";
import { initCv } from "./cv.js";
import { initEggs } from "./eggs.js";
import { ALGORITHMS, initHero, SORT_NAMES } from "./hero.js";
import { initPalette } from "./palette.js";
import { initProfile } from "./profile.js";
import { initProjects } from "./projects.js";
import { initRaster } from "./raster.js";
import { initScrollFx } from "./scroll-fx.js";
import { initTerminal } from "./terminal.js";
import { getTheme, initTheme, randomAccent, setAccent, setMotion, setTheme, SWATCHES, toggleTheme } from "./theme.js";
import { initToolbar } from "./toolbar.js";
import { reducedMotion } from "./util.js";

function safe(name, fn) {
  try {
    return fn();
  } catch (error) {
    console.error(`[${name}]`, error);
    return null;
  }
}

const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

safe("theme", initTheme);
let projectsApi = null;
safe("profile", () => initProfile(profile, {
  projects,
  onSkill: (tag) => {
    projectsApi?.filterByTag(tag);
    scrollToId("projekte");
  },
}));
projectsApi = safe("projects", () => initProjects({ projects, categories, statusLabels }));
const openProject = (id) => projectsApi?.open(id) ?? false;
safe("toolbar", () => initToolbar({ projects, categories, statusLabels, openProject }));
const hero = safe("hero", initHero);
safe("automation", () => initAutomation({ profile }));
safe("scroll", initScrollFx);
safe("raster", initRaster);
safe("cv", () => initCv({ profile, projects }));
initActivity({ profile, projects }).catch((error) => console.error("[activity]", error));

const actions = {
  openProject,
  setTheme: (theme) => (theme ? setTheme(theme) : toggleTheme()),
  setAccent,
  randomAccent,
  startSnake: () => hero?.startSnake(),
  startLife: () => hero?.startLife(),
  startBlocks: () => hero?.startBlocks(),
  startSignal: () => hero?.startSignal(),
  nextAlgorithm: () => { scrollToId("top"); hero?.nextMode(); },
  setAlgorithm: (id, option) => { scrollToId("top"); hero?.setMode(id, option); },
  algorithms: ALGORITHMS,
  sorts: SORT_NAMES,
};
safe("terminal", () => initTerminal({ profile, projects, actions }));
safe("eggs", () => initEggs({ hero, randomAccent }));

const sections = [
  ["top", "Start", "sparkle"],
  ["ich", "Ich: Über mich, Werdegang, Skills", "user"],
  ["projekte", "Projekte", "layers"],
  ["aktivitaet", "Aktivität (GitHub)", "branch"],
  ["automation", "Automation: Pipeline, Workflow & Rechner", "flow"],
  ["ueber", "Über diese Seite", "bolt"],
  ["kontakt", "Kontakt", "mail"],
  ["quellen", "Quellen & Credits", "book"],
];
safe("palette", () => initPalette(() => [
  ...sections.map(([id, title, icon]) => ({ group: "Navigation", title, icon, keywords: id, run: () => scrollToId(id) })),
  ...projects.map((p) => ({
    group: "Projekte", title: p.title, icon: "arrow-right", hint: statusLabels[p.status],
    keywords: `${p.id} ${p.category} ${(p.tags || []).join(" ")}`, run: () => openProject(p.id),
  })),
  { group: "Aktionen", title: getTheme() === "dark" ? "Helles Design" : "Dunkles Design", icon: getTheme() === "dark" ? "sun" : "moon", hint: "T", keywords: "theme hell dunkel light dark", run: () => toggleTheme() },
  { group: "Aktionen", title: "Lebenslauf als PDF", icon: "file", keywords: "cv drucken bewerbung", run: () => print() },
  { group: "Aktionen", title: "Snake spielen", icon: "gamepad", keywords: "game spiel easter egg", run: () => hero?.startSnake() },
  { group: "Aktionen", title: "Blockstapel spielen", icon: "blocks", keywords: "game spiel blöcke bloecke stapel zeilen", run: () => hero?.startBlocks() },
  { group: "Aktionen", title: "Signalfolge spielen", icon: "signal", keywords: "game spiel merken memory folge", run: () => hero?.startSignal() },
  { group: "Aktionen", title: "Game of Life selbst zeichnen", icon: "grid", keywords: "conway editor zeichnen muster gleiter", run: () => hero?.startLife() },
  { group: "Aktionen", title: "Nächster Hintergrund-Algorithmus", icon: "skip", keywords: "maze a* life algorithmus", run: actions.nextAlgorithm },
  ...ALGORITHMS.map((a) => ({ group: "Hintergrund", title: a.title, icon: "sparkle", keywords: `algorithmus hintergrund ${a.id} ${a.hint}`, run: () => actions.setAlgorithm(a.id) })),
  ...SORT_NAMES.map((name) => ({ group: "Sortieren", title: name, icon: "layers", keywords: `sortieren sort algorithmus ${name}`, run: () => actions.setAlgorithm("sort", name) })),
  { group: "Aktionen", title: "Zufällige Akzentfarbe", icon: "palette", keywords: "farbe color random", run: () => randomAccent() },
  { group: "Aktionen", title: reducedMotion() ? "Animationen einschalten" : "Animationen reduzieren", icon: "pause", keywords: "motion bewegung", run: () => setMotion(reducedMotion() ? "full" : "reduced") },
  ...SWATCHES.map((s) => ({ group: "Farben", title: `Akzent: ${s.name}`, icon: "palette", keywords: `farbe color ${s.value}`, run: () => setAccent(s.value) })),
  { group: "Farben", title: "Akzentfarbe zurücksetzen", icon: "refresh", keywords: "reset farbe", run: () => setAccent(null) },
]));

const TYPING = "textarea, select, [contenteditable], input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color])";
document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() !== "t" || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.target.closest?.(TYPING) || document.querySelector("#palette[open]")) return;
  toggleTheme();
});
