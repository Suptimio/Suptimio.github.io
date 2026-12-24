import { $, clamp, emit, h, icon, on, relativeTime, reducedMotion, svg, text } from "./util.js";

const CRON_UTC = { every: 3, minute: 17 };

const STEPS = [
  { icon: "clock", title: "Auslöser", detail: "alle 3 Stunden und bei jedem Push", sim: 0.3, log: () => ['on: schedule "17 */3 * * *" → Workflow startet'] },
  { icon: "branch", title: "Checkout", detail: "actions/checkout, auf Commit-SHA gepinnt", sim: 1.4, log: () => ["git checkout main  (persist-credentials: false)"] },
  { icon: "globe", title: "GitHub-API abfragen", detail: "node tools/fetch-github.mjs", sim: 2.8, log: (ctx) => [`GET /users/${ctx.login} · /repos · /commits · /events`, ctx.total != null ? `→ ${ctx.total} Commits an ${ctx.active} Tagen im letzten Jahr` : "→ Daten empfangen"] },
  { icon: "shield", title: "Prüfen & speichern", detail: "nur öffentliche Daten → data/github.json", sim: 0.4, log: () => ["Felder validiert, nur https://github.com/-Links → data/github.json"] },
  { icon: "box", title: "Seite bündeln", detail: "nur veröffentlichte Dateien → _site/", sim: 0.6, log: () => ["cp index.html … css js data demos → _site/"] },
  { icon: "bolt", title: "Deploy", detail: "GitHub Pages", sim: 3.2, log: () => ["upload-pages-artifact → deploy-pages"] },
  { icon: "check", title: "Live", detail: "neue Version ist online", sim: 0.2, log: () => ["✓ veröffentlicht, ganz ohne Handarbeit"] },
];

function nextRun(now = new Date()) {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours() - (now.getUTCHours() % CRON_UTC.every), CRON_UTC.minute));
  if (next <= now) next.setUTCHours(next.getUTCHours() + CRON_UTC.every);
  return next;
}
const until = (date) => {
  const min = Math.max(0, Math.round((date - Date.now()) / 60000));
  return min >= 60 ? `${Math.floor(min / 60)} Std. ${min % 60} Min.` : `${min} Min.`;
};
const clock = () => new Date().toLocaleTimeString("de-DE");

export function initAutomation({ profile }) {
  initPipeline(profile);
  initCalc();
  initFlow();
  initExamples(profile.automation?.examples || []);
}

function initPipeline(profile) {
  const list = $("#pipeline-steps");
  const log = $("#pipeline-log");
  const runBtn = $("#pipeline-run");
  const meta = $("#pipeline-meta");
  const next = $("#pipeline-next");
  if (!list || !log || !runBtn) return;
  const ctx = { login: profile.github?.login || "…", total: null, active: null, generatedAt: null };

  const items = STEPS.map((step) => h("li", { class: "pipe" },
    h("span", { class: "pipe__icon" }, icon(step.icon, "icon icon--sm")),
    h("span", { class: "pipe__text" }, h("b", {}, step.title), h("small", { class: "mono" }, step.detail)),
    h("span", { class: "pipe__state mono" }, ""),
  ));
  list.replaceChildren(...items);

  const renderMeta = () => {
    meta.textContent = ctx.generatedAt ? `Letzter echter Lauf: ${relativeTime(ctx.generatedAt)}` : "Noch kein Lauf protokolliert";
    next.textContent = `Nächster geplanter Lauf in ${until(nextRun())}`;
  };
  on("pf:github", (stats) => {
    if (!stats) return;
    ctx.total = stats.total ?? null;
    ctx.active = stats.active ?? null;
    ctx.generatedAt = stats.generatedAt ?? null;
    renderMeta();
  });
  renderMeta();
  setInterval(renderMeta, 30000);

  const line = (content, cls = "") => {
    log.append(h("p", { class: cls }, h("span", { class: "pl-time" }, clock()), " ", content));
    while (log.children.length > 40) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? 0 : ms));

  let running = false;
  runBtn.addEventListener("click", async () => {
    if (running) return;
    running = true;
    runBtn.setAttribute("aria-disabled", "true");
    log.replaceChildren();
    items.forEach((li) => { li.classList.remove("is-active", "is-done"); li.lastChild.textContent = ""; });
    line("Wiedergabe der Pipeline (Simulation mit echten Schritten)", "pl-dim");
    let total = 0;
    for (const [k, step] of STEPS.entries()) {
      const li = items[k];
      li.classList.add("is-active");
      li.lastChild.textContent = "läuft …";
      for (const msg of step.log(ctx)) {
        await sleep(260);
        line(msg);
      }
      await sleep(320 + step.sim * 120);
      total += step.sim;
      li.classList.remove("is-active");
      li.classList.add("is-done");
      li.lastChild.textContent = `${step.sim.toFixed(1).replace(".", ",")} s`;
    }
    line(`✓ Fertig nach ${total.toFixed(1).replace(".", ",")} s (simuliert)${ctx.generatedAt ? ` · echter Lauf ${relativeTime(ctx.generatedAt)}` : ""}`, "pl-ok");
    running = false;
    runBtn.removeAttribute("aria-disabled");
  });
}

const FREQ = [
  { label: "1× im Jahr", perYear: 1 },
  { label: "1× im Monat", perYear: 12 },
  { label: "1× pro Woche", perYear: 52 },
  { label: "täglich", perYear: 365 },
  { label: "5× am Tag", perYear: 5 * 365 },
  { label: "50× am Tag", perYear: 50 * 365 },
];
const SAVED = [
  { label: "1 Sek.", sec: 1 },
  { label: "5 Sek.", sec: 5 },
  { label: "30 Sek.", sec: 30 },
  { label: "1 Min.", sec: 60 },
  { label: "5 Min.", sec: 300 },
  { label: "15 Min.", sec: 900 },
  { label: "30 Min.", sec: 1800 },
  { label: "1 Std.", sec: 3600 },
  { label: "4 Std.", sec: 4 * 3600 },
];
const YEARS = 5;
const WORKDAY = 8 * 3600;
const EFFORTS = [
  { label: "Skript", hint: "~2 Std.", sec: 2 * 3600 },
  { label: "Tool", hint: "~3 Tage", sec: 3 * WORKDAY },
  { label: "App", hint: "~2 Monate", sec: 40 * WORKDAY },
];
const SCALE = [60, 240 * WORKDAY];
const PRESETS = [
  { label: "Rechnungen abtippen", freq: 4, saved: 4 },
  { label: "Diese Seite aktualisieren", freq: 3, saved: 4 },
  { label: "Dateien umbenennen", freq: 2, saved: 5 },
  { label: "Jahresbericht formatieren", freq: 0, saved: 8 },
];

const de = (value, digits = 1) => value.toLocaleString("de-DE", { maximumFractionDigits: digits });
const roundNice = (value) => (value < 10 ? Math.round(value * 10) / 10 : Math.round(value));
const unit = (value, one, many) => {
  const r = roundNice(value);
  return `${de(r)} ${r === 1 ? one : many}`;
};
function workTime(sec) {
  const hours = sec / 3600;
  if (sec < 60) return unit(sec, "Sekunde", "Sekunden");
  if (sec < 3600) return unit(sec / 60, "Minute", "Minuten");
  if (hours < 8) return unit(hours, "Stunde", "Stunden");
  if (hours < 40) return unit(hours / 8, "Arbeitstag", "Arbeitstage");
  if (hours < 160) return unit(hours / 40, "Arbeitswoche", "Arbeitswochen");
  if (hours < 1920) return unit(hours / 160, "Arbeitsmonat", "Arbeitsmonate");
  return unit(hours / 1920, "Arbeitsjahr", "Arbeitsjahre");
}
const shortTime = (sec) =>
  sec < 60 ? `${de(roundNice(sec))} Sek.` : sec < 3600 ? `${de(roundNice(sec / 60))} Min.` : `${de(roundNice(sec / 3600))} Std.`;
const scalePos = (sec) => clamp(Math.log(sec / SCALE[0]) / Math.log(SCALE[1] / SCALE[0]), 0, 1);

function verdict(sec, perDaySec) {
  if (perDaySec > WORKDAY) return "Die Aufgabe frisst jeden Tag mehr als einen ganzen Arbeitstag. Da muss automatisiert werden.";
  if (sec < 15 * 60) return "Lohnt sich kaum. Von Hand bist du schneller, außer das Bauen macht einfach Spaß.";
  if (sec < 2 * 3600) return "Für ein kurzes Skript reicht es, für mehr nicht.";
  if (sec < 3 * WORKDAY) return "Ein Skript lohnt sich, ein eigenes Tool eher noch nicht.";
  if (sec < 40 * WORKDAY) return "Da passt ein richtiges kleines Tool rein.";
  return "Hier lohnt sich sogar eine eigene Anwendung.";
}

function initCalc() {
  const host = $("#calc");
  if (!host) return;
  const state = { freq: 4, saved: 4 };

  const slider = (id, list, key, question) => {
    const input = h("input", { class: "range", id, type: "range", min: 0, max: list.length - 1, step: 1, value: state[key] });
    const out = h("output", { class: "calc__value mono", for: id });
    input.addEventListener("input", () => { state[key] = Number(input.value); update(); });
    const field = h("div", { class: "calc__field" },
      h("label", { class: "calc__q", for: id }, question),
      h("div", { class: "calc__row" }, input, out),
    );
    return { input, out, list, key, field };
  };
  const sliders = [
    slider("calc-freq", FREQ, "freq", "Wie oft fällt die Aufgabe an?"),
    slider("calc-saved", SAVED, "saved", "Wie viel Zeit spart die Automation jedes Mal?"),
  ];

  const big = h("strong", { class: "calc__big" });
  const math = h("span", { class: "calc__math mono" });
  const marks = EFFORTS.map((e) => h("span", { class: "calc__mark", vars: { "--at": `${(scalePos(e.sec) * 100).toFixed(2)}%` } },
    h("b", {}, e.label), h("small", {}, e.hint)));
  const track = h("div", { class: "calc__track", "aria-hidden": "true" },
    h("div", { class: "calc__bar" }, h("span", { class: "calc__fill" })),
    h("div", { class: "calc__marks" }, ...marks),
  );
  const say = h("p", { class: "calc__verdict" });
  const presetBtns = PRESETS.map((p) => h("button", {
    class: "calc__preset", type: "button", "aria-pressed": "false",
    onclick: () => { state.freq = p.freq; state.saved = p.saved; update(true); },
  }, p.label));

  host.replaceChildren(
    ...sliders.map((s) => s.field),
    h("div", { class: "calc__result", role: "status" },
      h("span", { class: "calc__label" }, "So viel Arbeitszeit darfst du investieren"),
      big, math,
    ),
    track,
    say,
    h("div", { class: "calc__presets", role: "group", "aria-label": "Beispiele" },
      h("span", { class: "calc__label" }, "Beispiele"), ...presetBtns),
    h("p", { class: "calc__note" },
      "Gerechnet mit 8-Stunden-Tagen, Wartung nicht eingerechnet. Idee nach ",
      h("a", { href: "https://xkcd.com/1205/", target: "_blank", rel: "noopener noreferrer" }, "xkcd 1205"), "."),
  );

  function update(syncInputs = false) {
    for (const s of sliders) {
      const item = s.list[state[s.key]];
      if (syncInputs) s.input.value = String(state[s.key]);
      s.out.textContent = item.label;
      s.input.setAttribute("aria-valuetext", item.label);
      s.input.style.setProperty("--fill-pct", `${(state[s.key] / (s.list.length - 1)) * 100}%`);
    }
    const f = FREQ[state.freq], saved = SAVED[state.saved];
    const runs = f.perYear * YEARS;
    const sec = runs * saved.sec;
    big.textContent = workTime(sec);
    math.textContent = `${de(runs, 0)} Durchläufe × ${saved.label} = ${shortTime(sec)}`;
    track.style.setProperty("--pos", `${(scalePos(sec) * 100).toFixed(2)}%`);
    marks.forEach((m, k) => m.classList.toggle("is-reached", sec >= EFFORTS[k].sec));
    say.textContent = verdict(sec, (f.perYear / 365) * saved.sec);
    presetBtns.forEach((b, k) => b.setAttribute("aria-pressed", String(PRESETS[k].freq === state.freq && PRESETS[k].saved === state.saved)));
  }
  update(true);
}

const FLOW_NODES = {
  mail: { icon: "mail", title: "Neue E-Mail", sub: "Postfach „Rechnungen“", at: [0, 1] },
  pdf: { icon: "file", title: "PDF auslesen", sub: "Text und Felder erkennen", at: [1, 1] },
  check: { icon: "shield", title: "Prüfen", sub: "Vollständig? Schon bezahlt?", at: [2, 1] },
  amount: { icon: "branch", title: "Über 500 €?", sub: "Wenn-Knoten", at: [3, 1] },
  approve: { icon: "user", title: "Freigabe anfragen", sub: "Nachricht an die Teamleitung", at: [4, 0] },
  book: { icon: "check", title: "Buchen & ablegen", sub: "Buchhaltung und Archiv", at: [5, 1] },
  human: { icon: "mail", title: "Mensch fragen", sub: "Rückfrage statt Absturz", at: [2, 2] },
};
const FLOW_EDGES = [
  { from: "mail", to: "pdf" },
  { from: "pdf", to: "check" },
  { from: "check", to: "amount", label: "ok" },
  { from: "check", to: "human", label: "Problem" },
  { from: "amount", to: "approve", label: "ja" },
  { from: "amount", to: "book", label: "nein" },
  { from: "approve", to: "book" },
];
const FLOW_MAILS = [
  {
    label: "Stromanbieter", hint: "86,40 €",
    from: "rechnung@stromanbieter.example", subject: "Ihre Stromrechnung November", file: "Rechnung_ST-2026-11-0381.pdf",
    invoice: { firma: "Stromanbieter", nummer: "ST-2026-11-0381", betrag: 86.4, datum: "28.11.2026", faellig: "12.12.2026" },
  },
  {
    label: "Druckerei", hint: "1.240 €",
    from: "rechnung@druckerei.example", subject: "Rechnung Flyer und Plakate", file: "RE-2026-311.pdf",
    invoice: { firma: "Druckerei", nummer: "RE-2026-311", betrag: 1240, datum: "27.11.2026", faellig: "11.12.2026" },
  },
  {
    label: "Webhosting", hint: "doppelt",
    from: "rechnung@webhosting.example", subject: "Erinnerung: Rechnung RE-5521", file: "RE-5521.pdf",
    invoice: { firma: "Webhosting", nummer: "RE-5521", betrag: 19.99, datum: "01.11.2026", faellig: "15.11.2026" },
  },
  {
    label: "Malerbetrieb", hint: "ohne Anhang",
    from: "rechnung@malerbetrieb.example", subject: "Rechnung Treppenhaus", file: null, invoice: null,
  },
];
const FLOW_STATES = ["idle", "running", "done", "warn", "waiting", "skipped"];
const STATE_TEXT = { idle: "bereit", running: "läuft …", done: "erledigt", warn: "Hinweis", waiting: "wartet", skipped: "nicht erreicht" };
const BADGE = { done: "✓", warn: "!", waiting: "…" };
const MANUAL_MIN = 5;

const euro = (value) => value.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
const seconds = (ms) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const hhmm = () => new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const slug = (str) => str.replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, "-");

function jsonValue(value) {
  if (typeof value === "string") return h("span", { class: "j-s" }, `"${value}"`);
  return h("span", { class: typeof value === "number" ? "j-n" : "j-b" }, String(value));
}
function jsonView(obj) {
  const entries = Object.entries(obj);
  const parts = [h("span", { class: "j-p" }, "{")];
  entries.forEach(([key, value], i) => {
    parts.push("\n  ", h("span", { class: "j-k" }, `"${key}"`), h("span", { class: "j-p" }, ": "), jsonValue(value));
    if (i < entries.length - 1) parts.push(h("span", { class: "j-p" }, ","));
  });
  parts.push("\n", h("span", { class: "j-p" }, "}"));
  return h("pre", { class: "flow__json mono" }, ...parts);
}

function initFlow() {
  const canvas = $("#flow-canvas");
  const mailsHost = $("#flow-mails");
  const inspect = $("#flow-inspect");
  const side = $("#flow-side");
  if (!canvas || !mailsHost || !inspect || !side) return;
  const sleep = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? 0 : ms));
  const archive = [
    { firma: "Webhosting", nummer: "RE-5521", betrag: 19.99 },
    { firma: "Bürobedarf", nummer: "BB-90412", betrag: 54.1 },
  ];

  const nodes = {};
  for (const [id, def] of Object.entries(FLOW_NODES)) {
    const badge = h("span", { class: "flow-node__badge", "aria-hidden": "true" });
    const el = h("button", { class: "flow-node is-idle", type: "button", title: def.sub, disabled: true, onclick: () => select(id) },
      h("span", { class: "flow-node__icon" }, icon(def.icon, "icon icon--sm")),
      h("span", { class: "flow-node__title" }, def.title),
      badge,
    );
    nodes[id] = { ...def, id, el, badge, state: "idle", output: null, ms: 0, x: 0, y: 0 };
  }
  const edges = FLOW_EDGES.map((e) => ({
    ...e,
    path: svg("path", { class: "flow-edge" }),
    label: e.label ? h("span", { class: "flow-edge__label" }, e.label) : null,
  }));
  const token = svg("circle", { class: "flow__token", r: 5, cx: -20, cy: -20 });
  const edgeLayer = svg("svg", { class: "flow__edges", "aria-hidden": "true" }, ...edges.map((e) => e.path), token);
  canvas.replaceChildren(edgeLayer, ...edges.map((e) => e.label).filter(Boolean), ...Object.values(nodes).map((n) => n.el));

  function layout() {
    const w = canvas.clientWidth;
    if (!w) return;
    const vertical = w < 720;
    canvas.classList.toggle("is-vertical", vertical);
    const [cols, rows] = vertical ? [3, 6] : [6, 3];
    const pad = 12;
    const colW = (w - pad * 2) / cols;
    const rowH = vertical ? 104 : 96;
    const height = rowH * rows + pad * 2;
    const nodeW = vertical ? Math.min(colW - 14, 128) : Math.min(colW - 48, 150);
    const nodeH = vertical ? 72 : 58;
    canvas.style.setProperty("--h", `${height}px`);
    canvas.style.setProperty("--nw", `${nodeW}px`);
    canvas.style.setProperty("--nh", `${nodeH}px`);
    edgeLayer.setAttribute("viewBox", `0 0 ${w} ${height}`);
    edgeLayer.setAttribute("width", String(w));
    edgeLayer.setAttribute("height", String(height));
    for (const n of Object.values(nodes)) {
      const [c, r] = vertical ? [n.at[1], n.at[0]] : n.at;
      n.x = pad + colW * (c + 0.5);
      n.y = pad + rowH * (r + 0.5);
      n.el.style.setProperty("--x", `${n.x}px`);
      n.el.style.setProperty("--y", `${n.y}px`);
    }
    const hw = nodeW / 2, hh = nodeH / 2;
    for (const e of edges) {
      const a = nodes[e.from], b = nodes[e.to];
      const sameRow = Math.abs(a.y - b.y) < 1, sameCol = Math.abs(a.x - b.x) < 1;
      let d;
      const sideways = sameRow || (!sameCol && !vertical);
      if (sideways) {
        const dir = Math.sign(b.x - a.x) || 1;
        const x1 = a.x + dir * hw, x2 = b.x - dir * hw, k = Math.abs(x2 - x1) / 2;
        d = `M${x1} ${a.y} C${x1 + dir * k} ${a.y} ${x2 - dir * k} ${b.y} ${x2} ${b.y}`;
      } else {
        const dir = Math.sign(b.y - a.y) || 1;
        const y1 = a.y + dir * hh, y2 = b.y - dir * hh, k = Math.abs(y2 - y1) / 2;
        d = `M${a.x} ${y1} C${a.x} ${y1 + dir * k} ${b.x} ${y2 - dir * k} ${b.x} ${y2}`;
      }
      e.path.setAttribute("d", d);
      if (e.label) {
        const len = e.path.getTotalLength();
        const p = e.path.getPointAtLength(len / 2);
        e.label.style.setProperty("--x", `${p.x}px`);
        e.label.style.setProperty("--y", `${p.y}px`);
        e.label.hidden = false;
        e.label.hidden = len < (sideways ? e.label.offsetWidth : e.label.offsetHeight) + 6;
      }
    }
  }
  new ResizeObserver(layout).observe(canvas);

  let selected = null;
  function select(id) {
    selected = id;
    for (const n of Object.values(nodes)) n.el.setAttribute("aria-pressed", String(n.id === id));
    renderInspect();
  }
  function renderInspect() {
    const n = nodes[selected];
    if (!n) {
      inspect.replaceChildren(
        h("span", { class: "flow__label" }, "Daten"),
        h("p", { class: "flow__empty" }, "Schick oben eine Mail los. Danach siehst du hier, welche Daten jeder Knoten an den nächsten weitergibt."),
      );
      return;
    }
    const stateText = STATE_TEXT[n.state] + (n.ms && n.state !== "running" && n.state !== "waiting" ? ` · ${seconds(n.ms)}` : "");
    inspect.replaceChildren(
      h("div", { class: "flow__inspect-head" },
        h("span", { class: "flow-node__icon" }, icon(n.icon, "icon icon--sm")),
        h("div", {}, h("b", {}, n.title), h("small", {}, n.sub)),
        h("span", { class: `flow__state is-${n.state} mono` }, stateText),
      ),
      h("span", { class: "flow__label" }, "Ausgabe"),
      n.output
        ? jsonView(n.output)
        : h("p", { class: "flow__empty" }, n.state === "running" ? "Läuft …" : "Dieser Knoten wurde im letzten Durchlauf nicht erreicht."),
    );
  }

  function setState(id, state) {
    const n = nodes[id];
    n.state = state;
    n.el.classList.remove(...FLOW_STATES.map((s) => `is-${s}`));
    n.el.classList.add(`is-${state}`);
    n.badge.textContent = BADGE[state] || "";
    n.el.setAttribute("aria-label", `${n.title}: ${STATE_TEXT[state]}`);
  }

  async function exec(id, ms, output, state = "done") {
    const n = nodes[id];
    setState(id, "running");
    select(id);
    await sleep(ms);
    n.output = output;
    n.ms = ms;
    n.el.disabled = false;
    setState(id, state);
    if (selected === id) renderInspect();
  }

  function travel(from, to) {
    const e = edges.find((x) => x.from === from && x.to === to);
    e.path.classList.add("is-active");
    const done = () => { e.path.classList.remove("is-active"); e.path.classList.add("is-done"); token.classList.remove("is-visible"); };
    if (reducedMotion()) { done(); return Promise.resolve(); }
    return new Promise((resolve) => {
      const start = performance.now(), dur = 520;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const p = e.path.getPointAtLength(e.path.getTotalLength() * eased);
        token.setAttribute("cx", String(p.x));
        token.setAttribute("cy", String(p.y));
        token.classList.add("is-visible");
        if (t < 1) requestAnimationFrame(tick);
        else { done(); resolve(); }
      };
      requestAnimationFrame(tick);
    });
  }

  const status = h("p", { class: "flow__status", role: "status" });
  let decide = null;
  const approveBox = h("div", { class: "flow__approve", hidden: true },
    h("button", { class: "btn btn--primary btn--sm", type: "button", onclick: () => decide?.(true) }, icon("check", "icon icon--sm"), "Freigeben"),
    h("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => decide?.(false) }, "Ablehnen"),
  );
  const archiveTitle = h("span", { class: "flow__label" });
  const archiveList = h("ul", { class: "flow__archive" });
  const stats = h("p", { class: "flow__stats" });
  side.replaceChildren(h("span", { class: "flow__label" }, "Status"), status, approveBox, archiveTitle, archiveList, stats);

  const setStatus = (msg, tone) => { status.textContent = msg; status.dataset.tone = tone; };
  function renderArchive() {
    archiveTitle.textContent = `Archiv · ${archive.length} Rechnungen`;
    archiveList.replaceChildren(...archive.slice(0, 4).map((a) => h("li", { class: a.fresh ? "is-new" : null },
      h("b", {}, a.firma), h("span", {}, `${a.nummer} · ${euro(a.betrag)}`))));
  }
  let processed = 0, lastMs = 0;
  function renderStats() {
    const parts = [`Von Hand: ca. ${MANUAL_MIN} Min. pro Rechnung (abtippen, prüfen, ablegen).`];
    if (lastMs) parts.push(` Workflow: ${seconds(lastMs)}, zum Zuschauen verlangsamt.`);
    if (processed) parts.push(` Gebucht in diesem Besuch: ${processed}, gespart ca. ${processed * MANUAL_MIN} Min.`);
    stats.textContent = parts.join("");
  }

  let busy = false, eggDone = false;
  const mailBtns = FLOW_MAILS.map((mail) => h("button", { class: "flow-mail", type: "button", onclick: () => run(mail) },
    icon("mail", "icon icon--sm"),
    h("span", {}, h("b", {}, mail.label), h("small", {}, mail.hint)),
  ));
  mailsHost.replaceChildren(h("span", { class: "flow__label" }, "Mail losschicken"), ...mailBtns);

  function reset() {
    for (const n of Object.values(nodes)) {
      n.output = null;
      n.ms = 0;
      n.el.disabled = true;
      setState(n.id, "idle");
    }
    for (const e of edges) e.path.classList.remove("is-active", "is-done");
    for (const a of archive) a.fresh = false;
    renderArchive();
    select(null);
  }

  function finish(msg, tone, started, waited) {
    lastMs = performance.now() - started - waited;
    for (const n of Object.values(nodes)) if (n.state === "idle") setState(n.id, "skipped");
    setStatus(msg, tone);
    renderStats();
    busy = false;
    for (const b of mailBtns) b.removeAttribute("aria-disabled");
    if (!eggDone) { eggDone = true; emit("pf:egg", "auto"); }
  }

  async function run(mail) {
    if (busy) return;
    busy = true;
    for (const b of mailBtns) b.setAttribute("aria-disabled", "true");
    reset();
    const started = performance.now();
    let waited = 0;
    const inv = mail.invoice;
    setStatus(`Neue Mail von ${mail.label} …`, "run");

    await exec("mail", 450, { von: mail.from, betreff: mail.subject, anhang: mail.file, empfangen: hhmm() });
    await travel("mail", "pdf");
    if (inv) await exec("pdf", 900, { firma: inv.firma, rechnungsnummer: inv.nummer, betrag: inv.betrag, waehrung: "EUR", datum: inv.datum, faellig: inv.faellig });
    else await exec("pdf", 600, { anhang: null, hinweis: "Kein PDF in der Mail gefunden" }, "warn");
    await travel("pdf", "check");

    const duplicate = inv && archive.some((a) => a.nummer === inv.nummer);
    if (!inv || duplicate) {
      await exec("check", 550, inv
        ? { vollstaendig: true, schon_im_archiv: true, ergebnis: "Problem" }
        : { vollstaendig: false, fehlt: "Rechnung als PDF", ergebnis: "Problem" }, "warn");
      await travel("check", "human");
      await exec("human", 600, inv
        ? { an: "Buchhaltung", betreff: `Doppelte Rechnung? ${inv.nummer}`, nachricht: `${inv.firma} hat ${inv.nummer} noch einmal geschickt. Die liegt schon im Archiv. Bitte kurz prüfen, bevor doppelt bezahlt wird.` }
        : { an: mail.from, betreff: `Re: ${mail.subject}`, nachricht: "Hallo, in Ihrer Mail fehlt die Rechnung. Könnten Sie sie bitte als PDF schicken? Danke!" });
      finish(inv ? "Doppelte Rechnung abgefangen. Die Buchhaltung schaut kurz drüber, bezahlt wird nichts." : "Anhang fehlt. Der Absender wurde automatisch und freundlich gefragt.", "warn", started, waited);
      return;
    }

    await exec("check", 550, { vollstaendig: true, schon_im_archiv: false, ergebnis: "ok" });
    await travel("check", "amount");
    const high = inv.betrag > 500;
    await exec("amount", 400, { betrag: inv.betrag, grenze: 500, ergebnis: high ? "ja → Freigabe" : "nein → direkt buchen" });

    if (high) {
      await travel("amount", "approve");
      const question = `${inv.firma}, ${euro(inv.betrag)}: freigeben?`;
      const approve = nodes.approve;
      approve.output = { an: "Teamleitung", nachricht: question, status: "wartet auf Antwort" };
      approve.el.disabled = false;
      setState("approve", "waiting");
      select("approve");
      setStatus(`Wartet auf Freigabe: ${inv.firma}, ${euro(inv.betrag)}. Die Teamleitung bist jetzt du.`, "wait");
      approveBox.hidden = false;
      approveBox.querySelector("button")?.focus({ preventScroll: true });
      const t0 = performance.now();
      const ok = await new Promise((resolve) => { decide = resolve; });
      decide = null;
      waited = performance.now() - t0;
      approveBox.hidden = true;
      approve.output = { an: "Teamleitung", nachricht: question, status: ok ? "freigegeben" : "abgelehnt", um: hhmm() };
      approve.ms = waited;
      setState("approve", ok ? "done" : "warn");
      renderInspect();
      if (!ok) {
        finish("Abgelehnt. Die Rechnung wird nicht gebucht und geht zur Klärung zurück.", "warn", started, waited);
        return;
      }
      await travel("approve", "book");
    } else {
      await travel("amount", "book");
    }

    const [, month, year] = inv.datum.split(".");
    await exec("book", 700, {
      buchung: `${inv.firma} · ${euro(inv.betrag)}`,
      zahlung: `vorgemerkt zum ${inv.faellig}`,
      ablage: `Archiv/${year}/${month}/${slug(inv.firma)}_${inv.nummer}.pdf`,
    });
    archive.unshift({ firma: inv.firma, nummer: inv.nummer, betrag: inv.betrag, fresh: true });
    renderArchive();
    processed++;
    finish(`Gebucht und abgelegt. ${high ? "Mit deiner Freigabe." : "Ganz ohne Handarbeit."}`, "ok", started, waited);
  }

  reset();
  setStatus("Bereit. Wähle oben eine Mail aus.", "idle");
  renderArchive();
  renderStats();
}

function initExamples(examples) {
  const host = $("#auto-examples");
  if (!host) return;
  host.replaceChildren(...examples.map((ex) => h("article", { class: "auto-example reveal" },
    h("span", { class: "auto-example__icon" }, icon(ex.icon || "bolt", "icon")),
    h("h4", {}, ex.title),
    text(ex.text, "p"),
    ex.tag ? h("span", { class: "tag" }, ex.tag) : null,
  )));
}
