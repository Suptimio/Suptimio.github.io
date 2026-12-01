import { $, emit, h, link } from "./util.js";
import { realEmail } from "./profile.js";

const norm = (str) => String(str || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

const SECTIONS = { ich: "ich", projekte: "projekte", projects: "projekte", aktivitaet: "aktivitaet", activity: "aktivitaet", automation: "automation", auto: "automation", ueber: "ueber", about: "ueber", kontakt: "kontakt", contact: "kontakt", quellen: "quellen", sources: "quellen", top: "top", "~": "top" };

export function initTerminal({ profile, projects, actions }) {
  const output = $("#terminal-output");
  const form = $("#terminal-form");
  const input = $("#terminal-input");
  if (!output || !form) return;
  const history = [];
  let cursor = 0;
  let lastList = [];

  function findProject(query) {
    const q = norm(query);
    if (!q) return null;
    if (/^\d+$/.test(q)) return lastList.length ? projects.find((p) => p.id === lastList[Number(q) - 1]) || null : null;
    const words = (p) => String(p.title).toLowerCase().split(/[^a-z0-9äöüß]+/).map(norm).filter(Boolean);
    const entries = projects.map((p) => ({ p, keys: [norm(p.id), norm(p.title), ...words(p)] }));
    const exact = entries.find(({ keys }) => keys.includes(q));
    if (exact) return exact.p;
    const starts = entries.filter(({ keys }) => keys.some((key) => key.startsWith(q)));
    if (starts.length === 1 && q.length >= 2) return starts[0].p;
    const inside = entries.filter(({ keys }) => keys.some((key) => key.includes(q)));
    if (inside.length === 1 && q.length >= 3) return inside[0].p;
    return null;
  }
  function openProject(p) {
    print(`Starte ${p.title} …`, "t-ok");
    actions.openProject(p.id);
  }

  const print = (content, cls = "") => {
    output.append(h("p", { class: cls }, content));
    output.scrollTop = output.scrollHeight;
  };
  const action = (label, fn) => h("button", { class: "t-link", type: "button", onclick: fn }, label);
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const commands = {
    help: {
      desc: "diese Übersicht",
      run: () => {
        print("Verfügbare Befehle:", "t-dim");
        for (const [name, cmd] of Object.entries(commands)) {
          if (!cmd.hidden) print([h("span", { class: "t-accent" }, name.padEnd(10)), cmd.desc]);
        }
        print("Tipp: Projektname eintippen öffnet das Projekt. Tab vervollständigt, ↑/↓ blättert, Esc verlässt das Terminal.", "t-dim");
      },
    },
    whoami: {
      desc: "wer ich bin",
      run: () => {
        print(profile.name, "t-accent");
        print(`${profile.role} · ${profile.facts?.[0]?.value || ""}`);
        if (profile.status) print(profile.status, "t-dim");
      },
    },
    about: { desc: "ein paar Sätze über mich", run: () => profile.about.forEach((p) => print(p)) },
    skills: {
      desc: "mein Werkzeugkasten",
      run: () => profile.skills.forEach((g) => print([h("span", { class: "t-accent" }, `${g.group}: `), g.items.join(", ")])),
    },
    ls: {
      desc: "Projekte auflisten",
      run: () => {
        lastList = projects.map((p) => p.id);
        projects.forEach((p, k) => {
          print([
            h("span", { class: "t-dim" }, `[${k + 1}] `),
            action(p.id, () => openProject(p)),
            h("span", { class: "t-dim" }, `  ${p.title} · ${p.category}`),
          ]);
        });
        print("Zum Öffnen einfach den Namen (z. B. viewlive) oder die Nummer eintippen.", "t-dim");
      },
    },
    open: {
      desc: "Projekt öffnen, z. B. open viewlive",
      run: (args) => {
        if (!args.length) return print("Welches Projekt? Probier: ls", "t-err");
        const p = findProject(args.join(" "));
        if (!p) return print(`Projekt „${args.join(" ")}“ nicht gefunden. Probier: ls`, "t-err");
        openProject(p);
      },
    },
    cd: {
      desc: "zu einem Abschnitt springen (ich, projekte, aktivitaet …)",
      run: (args) => {
        const target = SECTIONS[(args[0] || "~").toLowerCase()];
        if (target) return scrollTo(target);
        const p = findProject(args.join(" "));
        if (p) return openProject(p);
        print(`cd: ${args[0]}: Abschnitt nicht gefunden. Möglich: ${[...new Set(Object.values(SECTIONS))].join(", ")}`, "t-err");
      },
    },
    theme: {
      desc: "theme [dark|light]",
      run: (args) => {
        const next = args[0] === "dark" || args[0] === "light" ? args[0] : null;
        actions.setTheme(next);
        print(`Theme: ${next || "umgeschaltet"}`, "t-ok");
      },
    },
    color: {
      desc: "color <name|#hex|random|reset>",
      run: (args) => {
        const value = (args[0] || "").toLowerCase();
        if (!value) return print("Beispiele: color #22c55e · color orange · color random · color reset", "t-dim");
        if (value === "reset") { actions.setAccent(null); return print("Akzentfarbe zurückgesetzt.", "t-ok"); }
        const hex = value === "random" ? actions.randomAccent() : actions.setAccent(value);
        if (!hex) return print(`color: „${args[0]}“ ist keine gültige Farbe`, "t-err");
        print(`Akzentfarbe: ${hex}`, "t-ok");
        emit("pf:egg", "color");
      },
    },
    snake: { desc: "eine Runde Snake im Intro", run: () => { print("🐍 Viel Glück! (Esc beendet)", "t-ok"); actions.startSnake(); } },
    blocks: { desc: "Blockstapel im Intro: volle Zeilen räumen", run: () => { print("Viel Glück! ← → ↑ ↓ und Leertaste (Esc beendet)", "t-ok"); actions.startBlocks(); } },
    signal: { desc: "Signalfolge im Intro: ein Merkspiel", run: () => { print("Gut aufpassen … (Esc beendet)", "t-ok"); actions.startSignal(); } },
    life: { desc: "Game of Life selbst zeichnen", run: () => { print("Zeichne mit der Maus, Leertaste startet. (Esc beendet)", "t-ok"); actions.startLife(); } },
    sort: {
      desc: "sort [name|list]: Sortierverfahren im Intro",
      run: (args) => {
        const list = actions.sorts || [];
        const want = norm(args.join(" "));
        if (!want || want === "list" || want === "ls") {
          print(list.join(" · "), "t-accent");
          return print("Starten mit: sort <name>, z. B. sort merge", "t-dim");
        }
        const hit = list.find((name) => norm(name).startsWith(want)) || list.find((name) => norm(name).includes(want));
        if (!hit) return print(`sort: „${args.join(" ")}“ kenne ich nicht. Probier: sort list`, "t-err");
        actions.setAlgorithm("sort", hit);
        print(`Sortiere mit ${hit} ↑`, "t-ok");
      },
    },
    algo: {
      desc: "algo [name|list]: Hintergrund-Algorithmus",
      run: (args) => {
        const list = actions.algorithms || [];
        const want = norm(args.join(" "));
        if (want === "list" || want === "ls") {
          list.forEach((a) => print([h("span", { class: "t-accent" }, a.id.padEnd(9)), a.title]));
          return print("Wählen mit: algo <name>, z. B. algo sort", "t-dim");
        }
        if (want) {
          const hit = list.find((a) => a.id === want || norm(a.title).includes(want));
          if (!hit) return print(`algo: „${args.join(" ")}“ kenne ich nicht. Probier: algo list`, "t-err");
          actions.setAlgorithm(hit.id);
          return print(`Hintergrund: ${hit.title} ↑`, "t-ok");
        }
        actions.nextAlgorithm();
        print("Hintergrund gewechselt ↑ (algo list zeigt alle)", "t-ok");
      },
    },
    contact: {
      desc: "Kontaktmöglichkeiten",
      run: () => {
        const { email, github, linkedin } = profile.contact || {};
        if (realEmail(email)) print(["E-Mail:   ", link(`mailto:${email}`, email)]);
        if (github) print(["GitHub:   ", link(github, github.replace("https://", ""))]);
        if (linkedin) print(["LinkedIn: ", link(linkedin, "Profil")]);
        if (!realEmail(email)) print("E-Mail: noch nicht eingetragen", "t-dim");
        print(action("→ zum Kontakt-Abschnitt", () => scrollTo("kontakt")));
      },
    },
    clear: { desc: "Bildschirm leeren", run: () => output.replaceChildren() },
    history: { desc: "Befehlsverlauf", run: () => history.forEach((c, i) => print(`${String(i + 1).padStart(3)}  ${c}`, "t-dim")) },
    date: { hidden: true, run: () => print(new Date().toLocaleString("de-DE")) },
    pwd: { hidden: true, run: () => print("/home/gast/portfolio") },
    echo: { hidden: true, run: (args) => print(args.join(" ")) },
    exit: { hidden: true, run: () => print("Hier gibt's kein Entkommen. Aber du kannst einfach weiterscrollen ↓", "t-dim") },
    sudo: {
      hidden: true,
      run: (args) => {
        if (args.join(" ").startsWith("rm")) print("Nö. 🙂", "t-err");
        else print("gast ist nicht in der sudoers-Datei. Dieser Vorfall wird gemeldet … an niemanden. 😉", "t-err");
        emit("pf:egg", "sudo");
      },
    },
    hire: {
      hidden: true,
      run: () => {
        print("Gute Entscheidung! 🎉 Leite weiter zum Kontakt …", "t-ok");
        emit("pf:egg", "hire");
        setTimeout(() => scrollTo("kontakt"), 700);
      },
    },
    rm: { hidden: true, run: () => print("Lieber nicht. Hier wird nichts gelöscht.", "t-err") },
    vim: { hidden: true, run: () => print("Du kommst hier nie wieder raus … Spaß, :q! 😄", "t-dim") },
    cat: { hidden: true, run: (args) => print(args[0] ? `cat: ${args[0]}: Keine Berechtigung (aber netter Versuch)` : "🐈", "t-dim") },
  };
  const aliases = { "?": "help", projects: "ls", projekte: "ls", dir: "ls", ll: "ls", "hire-me": "hire", hireme: "hire", kontakt: "contact", mail: "contact", next: "algo", gameoflife: "life", start: "open", run: "open" };

  function execute(raw) {
    const line = raw.trim();
    if (!line) return;
    history.push(line);
    cursor = history.length;
    print(line, "t-cmd");
    const [rawName, ...args] = line.split(/\s+/);
    const lower = rawName.toLowerCase();
    const name = aliases[lower] || lower;
    const cmd = commands[name];
    if (!cmd) {
      const p = findProject(line);
      if (p) return openProject(p);
      const pool = [...Object.keys(commands).filter((c) => !commands[c].hidden), ...projects.map((x) => x.id)];
      const best = pool.map((c) => [c, distance(lower, c)]).sort((a, b) => a[1] - b[1])[0];
      if (best && best[1] <= Math.max(1, Math.floor(lower.length / 3))) {
        return print(["command not found: ", rawName, ". Meintest du ", action(best[0], () => execute(best[0])), "?"], "t-err");
      }
      return print(`command not found: ${rawName}. Tippe „help“ oder „ls“`, "t-err");
    }
    try {
      cmd.run(args);
    } catch (error) {
      print(`Fehler: ${error.message}`, "t-err");
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    execute(input.value);
    input.value = "";
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" && history.length) {
      cursor = Math.max(0, cursor - 1);
      input.value = history[cursor];
      event.preventDefault();
    } else if (event.key === "ArrowDown" && history.length) {
      cursor = Math.min(history.length, cursor + 1);
      input.value = history[cursor] || "";
      event.preventDefault();
    } else if (event.key === "Escape") {
      input.blur();
    } else if (event.key === "Tab") {
      const value = input.value;
      const [first, second] = value.split(/\s+/);
      let options;
      if (value.includes(" ") && (first === "open" || first === "cd")) {
        const pool = first === "open" ? projects.map((p) => p.id) : Object.keys(SECTIONS);
        options = pool.filter((id) => id.startsWith(second || "")).map((id) => `${first} ${id}`);
      } else {
        const pool = [...Object.keys(commands).filter((c) => !commands[c].hidden), ...projects.map((p) => p.id)];
        options = pool.filter((c) => c.startsWith(first.toLowerCase()));
      }
      if (options.length === 1) input.value = `${options[0]}${value.includes(" ") ? "" : " "}`;
      else if (options.length > 1) print(options.join("   "), "t-dim");
      if (value) event.preventDefault();
    }
  });

  $("#terminal")?.addEventListener("click", (event) => {
    if (!getSelection()?.toString() && !event.target.closest("a, button")) input.focus({ preventScroll: true });
  });

  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && document.activeElement === input) input.blur();
  }).observe(form);

  print(`Willkommen! Das hier ist ein echtes (Mini-)Terminal.`, "t-dim");
  print(["Tippe ", action("help", () => execute("help")), " oder probier ", action("whoami", () => execute("whoami")), ", ", action("ls", () => execute("ls")), ", ", action("snake", () => execute("snake")), "."]);
}
