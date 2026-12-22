import { MODES, frequency } from "./grains.js";
import { createPlate, reducedMotion } from "./plate.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const plates = [];

/* Design */
const themeButton = $("theme");
const paintTheme = () => {
  themeButton.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--stage").trim();
  for (const plate of plates) plate.recolor();
};
themeButton.addEventListener("click", async () => {
  const swap = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch { /* gilt dann nur für diesen Besuch */ }
    paintTheme();
  };
  if (!document.startViewTransition || reducedMotion()) return swap();
  const { left, top, width, height } = themeButton.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  await document.startViewTransition(swap).ready;
  root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
    { duration: 650, easing: "cubic-bezier(.77, 0, .175, 1)", pseudoElement: "::view-transition-new(root)" },
  );
});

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
// Die Projekte bestehen aus mehreren Abschnitten, deshalb zählt der letzte Anker über der Bildschirmmitte.
const navLinks = [...document.querySelectorAll(".bar-links a")];
const markSection = () => {
  const current = navLinks.findLast((a) => document.querySelector(a.hash).getBoundingClientRect().top < innerHeight / 2);
  for (const a of navLinks) a.toggleAttribute("aria-current", a === current);
};
addEventListener("scroll", markSection, { passive: true });
markSection();

// Solange der große Name zu sehen ist, braucht die Kopfzeile ihn nicht.
new IntersectionObserver(([entry]) => {
  document.body.classList.toggle("at-top", entry.isIntersecting);
  document.querySelector(".bar-name").inert = entry.isIntersecting;
}, { rootMargin: "-60px 0px 0px" }).observe($("name"));

/* Der Name schwingt mit der Platte: jeder Buchstabe wird breiter oder schmaler. */
const name = $("name");
const letters = [];
name.setAttribute("aria-label", name.textContent);
name.replaceChildren(...name.textContent.split(" ").map((word) => {
  const w = document.createElement("span");
  w.ariaHidden = "true";
  w.append(...[...word].map((char) => {
    const s = document.createElement("span");
    s.textContent = char;
    letters.push(s);
    return s;
  }));
  return w;
}));
let mode = Number($("tone").value);
const waveName = (drive, time) => {
  const nodes = MODES[mode][1];
  letters.forEach((s, i) => {
    const wave = Math.cos((i / (letters.length - 1)) * nodes * Math.PI) * Math.sin(time * 7);
    s.style.fontStretch = `${(100 + wave * drive * 25).toFixed(1)}%`;
  });
};

/* Platten */
const tone = $("tone");
let audio;
const hum = () => {
  if ($("sound").getAttribute("aria-pressed") !== "true") return;
  audio ??= new AudioContext();
  audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime;
  osc.frequency.value = frequency(MODES[mode]);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.07, t + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  osc.connect(gain).connect(audio.destination);
  hum.last?.stop(t + 0.03);
  hum.last = osc;
  osc.start(t);
  osc.stop(t + 2.7);
};
const showTone = () => {
  const text = `${frequency(MODES[mode])} Hz`;
  $("tone-value").textContent = text;
  tone.setAttribute("aria-valuetext", text);
  tone.style.setProperty("--fill", `${(mode / (MODES.length - 1)) * 100}%`);
};
showTone();

const small = matchMedia("(max-width: 700px)").matches;
try {
  const hero = createPlate($("hero-sand"), $("hero-slot"), { grains: small ? 14000 : 30000, onFrame: waveName });
  plates.push(hero);
  hero.setMode(mode, 5);
  const play = (next) => {
    mode = next;
    showTone();
    hero.setMode(mode);
    hum();
  };
  tone.addEventListener("input", () => play(Number(tone.value)));
  $("sound").addEventListener("click", (event) => {
    const on = event.currentTarget.getAttribute("aria-pressed") !== "true";
    event.currentTarget.setAttribute("aria-pressed", String(on));
    if (on) play(mode);
    else hum.last?.stop();
  });
  $("hero-slot").addEventListener("plate-tap", () => {
    tone.value = (mode + 1) % MODES.length;
    play(Number(tone.value));
  });

  const contact = createPlate($("contact-sand"), $("contact-slot"), {
    half: [2.5, 1], yaw: 0.2, pitch: 1.02, grains: small ? 14000 : 30000,
  });
  plates.push(contact);
  await document.fonts.load("800 100px Archivo");
  contact.setText("HALLO");
  const input = $("sand-name");
  let wait;
  input.addEventListener("input", () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      const value = input.value.trim();
      contact.setText(value || "HALLO");
      const subject = value ? `?subject=${encodeURIComponent(`Nachricht von ${value}`)}` : "";
      $("mail").href = `mailto:lukas.alischer04@gmail.com${subject}`;
    }, 350);
  });
} catch (error) {
  console.warn("Platte nicht verfügbar:", error);
  root.classList.add("no-plate");
}
paintTheme();

/* Einmal auslösen, sobald ein Element gut sichtbar ist */
const once = (element, run) => {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    run();
  }, { threshold: 0.35 }).observe(element);
};

/* ViewLive: Quelltext gegen Dokument schieben */
const compare = $("compare");
const range = $("compare-range");
const setCompare = () => compare.style.setProperty("--p", `${range.value}%`);
range.addEventListener("input", () => { compare.classList.remove("gliding"); setCompare(); });
if (!reducedMotion()) {
  compare.style.setProperty("--p", "100%");
  once(compare, () => { compare.classList.add("gliding"); setCompare(); });
}

/* Blackout: acht Häuser mit 128 bis 1 Fenstern, jede Summe ist eine Binärzahl */
const skyline = $("skyline");
const COLUMNS = [8, 8, 4, 4, 2, 2, 1, 1];
let target = 202;
const houses = COLUMNS.map((columns, i) => {
  const value = 2 ** (7 - i);
  const house = document.createElement("button");
  house.type = "button";
  house.className = `house cols-${columns}`;
  house.setAttribute("aria-pressed", "false");
  house.setAttribute("aria-label", `Haus mit ${value} ${value === 1 ? "Fenster" : "Fenstern"}`);
  const windows = document.createElement("span");
  windows.className = "windows";
  windows.append(...Array.from({ length: value }, () => document.createElement("i")));
  const label = document.createElement("span");
  label.className = "switch";
  label.textContent = value;
  house.append(windows, label);
  house.addEventListener("click", () => {
    house.setAttribute("aria-pressed", String(house.getAttribute("aria-pressed") !== "true"));
    checkGrid();
  });
  return house;
});
skyline.append(...houses);
const strong = (text) => Object.assign(document.createElement("strong"), { textContent: text });
function checkGrid() {
  const bits = houses.map((h) => (h.getAttribute("aria-pressed") === "true" ? 1 : 0));
  const lit = parseInt(bits.join(""), 2);
  const solved = lit === target;
  $("grid-game").classList.toggle("solved", solved);
  if (!solved) {
    $("order").replaceChildren("Bring genau ", strong(target), " Fenster zum Leuchten. Gerade sind es ", strong(lit), ".");
    return;
  }
  const again = Object.assign(document.createElement("button"), { type: "button", className: "link", textContent: "Neue Zahl" });
  again.addEventListener("click", () => {
    let next;
    do next = 3 + Math.floor(Math.random() * 252); while (next === target);
    target = next;
    for (const h of houses) h.setAttribute("aria-pressed", "false");
    checkGrid();
    houses[0].focus();
  });
  $("order").replaceChildren("Das Netz steht. ", strong(lit), " ist binär ", strong(bits.join("")), ". ", again);
}

/* Werdegang: Balken bis zum heutigen Monat */
const today = new Date();
$("gantt").style.setProperty("--span", (today.getFullYear() - 2023) * 12 + today.getMonth() + 1 - 6);
if (!reducedMotion()) {
  $("gantt").classList.add("waiting");
  once($("gantt"), () => $("gantt").classList.remove("waiting"));
}

/* Kenntnisse nach Projekt */
const filters = [...document.querySelectorAll("[data-filter]")];
const showTools = (id) => {
  for (const b of filters) b.setAttribute("aria-pressed", String(b.dataset.filter === id));
  for (const li of $("tools").querySelectorAll("li")) li.classList.toggle("used", (li.dataset.in ?? "").split(" ").includes(id));
};
for (const b of filters) b.addEventListener("click", () => showTools(b.dataset.filter));
showTools("viewlive");

/* Commits aus dem Schnappschuss der GitHub Action */
fetch("data/github.json").then((r) => r.json()).then(({ recent, generatedAt }) => {
  if (!recent?.length) return;
  const format = (iso, options) => new Date(iso).toLocaleDateString("de-DE", options);
  $("commit-list").append(...recent.slice(0, 5).map(({ repo, message, date, url }) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    if (new URL(url).hostname === "github.com") a.href = url;
    a.lang = "en";
    a.textContent = message;
    const meta = document.createElement("span");
    meta.textContent = `${repo}, ${format(date, { day: "numeric", month: "long" })}`;
    li.append(a, meta);
    return li;
  }));
  $("commit-date").textContent = `Stand ${format(generatedAt, { day: "numeric", month: "long", year: "numeric" })}`;
  $("commits").hidden = false;
}).catch(() => { /* ohne Schnappschuss bleibt die Liste ausgeblendet */ });

/* Demos: laufen im iframe ohne Zugriff auf diese Seite */
const POPUPS = "allow-scripts allow-popups allow-popups-to-escape-sandbox";
const DEMOS = {
  viewlive: { title: "ViewLive", src: "demos/viewlive/index.html", sandbox: `${POPUPS} allow-downloads`, allow: "clipboard-write" },
  blackout: { title: "Blackout", src: "demos/blackout/index.html", sandbox: "allow-scripts" },
  minigames: { title: "Blackout, einzelne Rätsel", src: "demos/blackout-minigames/index.html", sandbox: "allow-scripts" },
  kite: { title: "KITE", src: "demos/kite/index.html", sandbox: POPUPS },
};
const demoFrame = ({ title, sandbox, allow }, src) => {
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.setAttribute("sandbox", sandbox);
  if (allow) frame.allow = allow;
  frame.src = src;
  frame.addEventListener("load", () => {
    frame.focus();
    frame.contentWindow.postMessage({ type: "portfolio-demo-visible" }, "*");
  });
  return frame;
};
const dialog = $("demo");
for (const button of document.querySelectorAll("[data-demo]")) {
  button.addEventListener("click", () => {
    const demo = DEMOS[button.dataset.demo];
    const hash = button.dataset.demo === "viewlive" ? `#theme=${root.dataset.theme}` : "";
    $("demo-title").textContent = demo.title;
    $("demo-tab").href = demo.src;
    $("demo-stage").replaceChildren(demoFrame(demo, demo.src + hash));
    dialog.showModal();
  });
}
$("demo-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener("close", () => $("demo-stage").replaceChildren());
$("kite-start").addEventListener("click", () => $("phone").replaceChildren(demoFrame(DEMOS.kite, DEMOS.kite.src)));

/* Kontakt */
$("copy").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText("lukas.alischer04@gmail.com");
    button.textContent = "Adresse kopiert";
  } catch {
    button.textContent = "Kopieren nicht möglich";
  }
  setTimeout(() => { button.textContent = "Adresse kopieren"; }, 2000);
});
$("print").addEventListener("click", () => print());
