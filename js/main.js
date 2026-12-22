import { NOTES, automatisiere, readMessage, slot } from "./read.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const MAIL = "lukas.alischer04@gmail.com";
const still = matchMedia("(prefers-reduced-motion: reduce)");

/* Design */
const themeButton = $("theme");
const paintTheme = () => {
  themeButton.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--blue").trim();
};
themeButton.addEventListener("click", () => {
  const swap = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch { /* gilt dann nur für diesen Besuch */ }
    paintTheme();
  };
  if (!document.startViewTransition || still.matches) swap();
  else document.startViewTransition(swap);
});
paintTheme();

/* Navigation */
const menuButton = $("menu-button");
const setMenu = (open) => {
  menuButton.setAttribute("aria-expanded", String(open));
  $("menu").classList.toggle("open", open);
};
menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
$("menu").addEventListener("click", () => setMenu(false));
addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || menuButton.getAttribute("aria-expanded") !== "true") return;
  setMenu(false);
  menuButton.focus();
});

/* Textmarker: streicht Fundstellen im Text an. hits: [{ kind, index, length }] */
function highlight(el, text, hits) {
  const parts = [];
  let at = 0;
  for (const { kind, index, length, fresh } of hits.toSorted((a, b) => a.index - b.index)) {
    if (index < at) continue;
    const mark = document.createElement("mark");
    mark.dataset.kind = kind;
    if (fresh) mark.className = "fresh";
    mark.textContent = text.slice(index, index + length);
    parts.push(text.slice(at, index), mark);
    at = index + length;
  }
  el.replaceChildren(...parts, text.slice(at));
}

/* Das Programm: jeder Schritt ist ein yield in automatisiere() */
const KINDS = ["zeit", "was", "wo"];
const FIRST_LINE = 2;
const PACE = [760, 420, 220, 130, 100, 90, 80, 80]; // Millisekunden je Schritt: erst zum Mitlesen, dann in vollem Tempo
const runButton = $("run");
const rows = [...$("rows").rows];
const notes = NOTES.map((text) => {
  const li = document.createElement("li");
  const p = document.createElement("p");
  p.textContent = text;
  li.append(p);
  return li;
});
const lines = automatisiere.toString().split("\n").map((text) => {
  const code = document.createElement("code");
  code.textContent = text;
  return code;
});
$("notes").append(...notes);
$("source").append(...lines);
$("machine-input").hidden = false;

let program;
let previous;
let count;
let found;
let sorted;
let timer;
let running = false;

const setRunning = (on) => {
  running = on;
  clearTimeout(timer);
  runButton.textContent = on ? "Anhalten" : count < NOTES.length * 4 ? "Weiter" : "Nochmal";
};
const activeLine = (n) => lines.forEach((line, i) => {
  if (i === n) line.dataset.kind = KINDS[n - FIRST_LINE] ?? "all";
  else delete line.dataset.kind;
});

function reset() {
  count = 0;
  previous = undefined;
  sorted = [];
  found = [];
  notes.forEach((li, i) => {
    li.className = "";
    li.firstChild.textContent = NOTES[i];
  });
  for (const row of rows) row.className = "waiting";
  activeLine(-1);
  program = automatisiere(NOTES, { neu });
}

function neu({ zeit, was, wo }) {
  const row = rows.find((r) => r.cells[0].textContent === zeit.value && r.cells[1].textContent === was.value && r.cells[2].textContent === wo.value);
  sorted.splice(slot(sorted.map((s) => s.key), zeit.key), 0, { key: zeit.key, row });
  return row;
}

// Die Zeilen stehen im HTML schon in der richtigen Reihenfolge. Verschoben wird nur sichtbar, per transform.
function arrange(added) {
  const top = rows[0].offsetTop;
  let y = 0;
  for (const { row } of sorted) {
    const move = `translateY(${y - (row.offsetTop - top)}px)`;
    if (row === added) {
      row.style.transition = "none";
      row.style.transform = move;
      row.offsetWidth;
      row.style.transition = "";
      row.className = "";
    } else {
      row.style.transform = move;
    }
    y += row.offsetHeight;
  }
}

function fly(note, row, duration) {
  const marks = [...note.querySelectorAll("mark")];
  for (const mark of marks) {
    const cell = row.cells[KINDS.indexOf(mark.dataset.kind)];
    const [from, to] = [mark.getBoundingClientRect(), cell.getBoundingClientRect()];
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.dataset.kind = mark.dataset.kind;
    chip.ariaHidden = "true";
    chip.textContent = cell.textContent;
    chip.style.left = `${from.left + scrollX}px`;
    chip.style.top = `${from.top + scrollY}px`;
    document.body.append(chip);
    const pad = parseFloat(getComputedStyle(cell).paddingLeft);
    chip.animate([
      { transform: "none", opacity: 1 },
      { opacity: 1, offset: 0.85 },
      { transform: `translate(${to.left + pad - 8 - from.left}px, ${to.top + (to.height - chip.offsetHeight) / 2 - from.top}px)`, opacity: 0 },
    ], { duration, easing: "cubic-bezier(0.77, 0, 0.175, 1)" }).finished.finally(() => chip.remove());
  }
}

// Ein Schritt des Programms. Gibt false zurück, wenn es fertig ist.
function step(animated) {
  const { value, done } = program.next(previous);
  if (done) {
    activeLine(-1);
    return false;
  }
  previous = value;
  const index = Math.floor(count / 4);
  const part = count % 4;
  const note = notes[index];
  count += 1;
  activeLine(FIRST_LINE + part);
  if (part === 0) {
    found = [];
    note.className = "reading";
  }
  if (part < 3) {
    found.push({ kind: KINDS[part], index: value.index, length: value.length });
    highlight(note.firstChild, NOTES[index], found.map((hit, i) => ({ ...hit, fresh: animated && i === part })));
  } else {
    arrange(value);
    if (animated) fly(note, value, Math.min(Math.max(PACE[index], 260), 620));
    note.className = "done";
  }
  return true;
}

function loop() {
  if (!step(true)) return setRunning(false);
  const index = Math.floor((count - 1) / 4);
  timer = setTimeout(loop, PACE[index]);
}

function start() {
  reset();
  setRunning(true);
  timer = setTimeout(loop, 500);
}

runButton.addEventListener("click", () => {
  if (running) return setRunning(false);
  if (count >= NOTES.length * 4) return start();
  setRunning(true);
  loop();
});
$("step").addEventListener("click", () => {
  if (count >= NOTES.length * 4) reset();
  step(!still.matches);
  setRunning(false);
});
addEventListener("resize", () => arrange());

reset();
if (still.matches) {
  while (step(false));
  setRunning(false);
  runButton.hidden = true;
} else {
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    // Erst wird oben der Name abgetippt, dann läuft das Programm.
    timer = setTimeout(start, scrollY < 100 ? 1500 : 200);
  }, { threshold: 0.6 }).observe($("notes"));
}

/* Nächster geplanter Lauf der GitHub Action: 17 Minuten nach jeder dritten Stunde (UTC), siehe pages.yml */
const next = new Date();
next.setUTCHours(Math.floor((next.getUTCHours() * 60 + next.getUTCMinutes() - 17) / 180) * 3 + 3, 17, 0, 0);
$("next-run").textContent = `nächster Lauf geplant um ${next.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr`;

/* Commits aus dem Schnappschuss der GitHub Action */
fetch("data/github.json").then((r) => r.json()).then(({ recent }) => {
  const commits = recent.filter((c) => c.repo.startsWith("ViewLive") && new URL(c.url).hostname === "github.com").slice(0, 4);
  if (!commits.length) return;
  $("commit-list").append(...commits.map(({ message, date, url }) => {
    const li = document.createElement("li");
    const hash = Object.assign(document.createElement("code"), { textContent: url.split("/").at(-1).slice(0, 7) });
    const link = Object.assign(document.createElement("a"), { href: url, textContent: message, lang: "en" });
    const day = Object.assign(document.createElement("time"), {
      dateTime: date, textContent: new Date(date).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }),
    });
    li.append(hash, link, day);
    return li;
  }));
  $("commits").hidden = false;
}).catch(() => { /* ohne Schnappschuss bleibt die Liste ausgeblendet */ });

/* Demos: die echten Anwendungen, im iframe ohne Zugriff auf diese Seite */
const POPUPS = "allow-scripts allow-popups allow-popups-to-escape-sandbox";
const DEMOS = {
  viewlive: { title: "ViewLive", src: "demos/viewlive/index.html", sandbox: `${POPUPS} allow-downloads`, allow: "clipboard-write" },
  blackout: { title: "Blackout", src: "demos/blackout/index.html", sandbox: "allow-scripts" },
  kite: { title: "KITE", src: "demos/kite/index.html", sandbox: POPUPS },
};
for (const button of document.querySelectorAll("[data-demo]")) {
  button.addEventListener("click", () => {
    const { title, src, sandbox, allow } = DEMOS[button.dataset.demo];
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.setAttribute("sandbox", sandbox);
    if (allow) frame.allow = allow;
    frame.src = button.dataset.demo === "viewlive" ? `${src}#theme=${root.dataset.theme}&autoplay=1` : src;
    frame.addEventListener("load", () => {
      frame.focus({ preventScroll: true });
      frame.contentWindow.postMessage({ type: "portfolio-demo-visible" }, "*");
    });
    const stage = button.closest(".stage");
    stage.classList.add("running");
    stage.replaceChildren(frame);
  });
}

/* Kenntnisse: anstreichen, was in einem Projekt steckt */
const picks = [...document.querySelectorAll("[data-pick]")];
for (const button of picks) {
  button.addEventListener("click", () => {
    const project = button.getAttribute("aria-pressed") === "true" ? null : button.dataset.pick;
    for (const b of picks) b.setAttribute("aria-pressed", String(b.dataset.pick === project));
    for (const li of document.querySelectorAll(".tools li")) {
      li.classList.toggle("marked", project !== null && (li.dataset.in ?? "").split(" ").includes(project));
    }
  });
}

/* Kontakt: liest die Nachricht mit und bereitet eine E-Mail vor */
const FIELD_KIND = { Thema: "was", Beginn: "zeit", Umfang: "zeit" };
const message = $("message");
const values = readMessage("").map(({ label }) => {
  const [group, dt, dd] = ["div", "dt", "dd"].map((tag) => document.createElement(tag));
  dt.textContent = label;
  group.append(dt, dd);
  $("fields").append(group);
  return dd;
});
function readAlong() {
  const text = message.value;
  const fields = readMessage(text);
  highlight($("mirror"), `${text}\n`, fields.filter((f) => f.hit).map(({ label, hit }) => ({ ...hit, kind: FIELD_KIND[label] ?? "wo" })));
  fields.forEach(({ label, hit }, i) => {
    values[i].textContent = hit?.value ?? "";
    if (hit) values[i].dataset.kind = FIELD_KIND[label] ?? "wo";
    else delete values[i].dataset.kind;
  });
  const known = fields.filter((f) => f.hit);
  const value = (label) => known.find((f) => f.label === label)?.hit.value;
  const subject = [value("Thema") ?? "Nachricht über deine Website", value("Firma")].filter(Boolean).join(", ");
  const body = [text.trim(), known.map((f) => `${f.label}: ${f.hit.value}`).join("\n")].filter(Boolean).join("\n\n");
  $("send").href = text.trim() ? `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : `mailto:${MAIL}`;
}
message.addEventListener("input", readAlong);
message.addEventListener("scroll", () => { $("mirror").scrollTop = message.scrollTop; });
$("example").addEventListener("click", () => {
  message.value = "Hi Lukas, hier ist Mia Beispiel von der Firma Musterwerk. Wir suchen ab März 2027 einen Werkstudenten, so 20 Std die Woche. Meld dich: mia@musterwerk.example";
  readAlong();
});
$("reader").hidden = false;
readAlong();

$("copy").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(MAIL);
    button.textContent = "Adresse kopiert";
  } catch {
    button.textContent = "Kopieren nicht möglich";
  }
  setTimeout(() => { button.textContent = "Adresse kopieren"; }, 2000);
});
$("print").addEventListener("click", () => print());
