import { $, emit, formatDate, h, icon, link, relativeTime, svg, text } from "./util.js";
import { countUp, onVisible } from "./scroll-fx.js";

const DAY = 864e5;
const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const EVENT_LABELS = {
  PushEvent: "Push nach",
  CreateEvent: "Erstellt in",
  PullRequestEvent: "Pull Request in",
  IssuesEvent: "Issue in",
  IssueCommentEvent: "Kommentar in",
  ReleaseEvent: "Release von",
  WatchEvent: "Stern für",
  ForkEvent: "Fork von",
  PublicEvent: "Veröffentlicht:",
};

const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const ghUrl = (u) => (typeof u === "string" && u.startsWith("https://github.com/") ? u : null);
const str = (v, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const validDate = (d) => typeof d === "string" && !Number.isNaN(Date.parse(d));
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const utcMidnight = (t) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };

function sanitize(raw) {
  if (!raw || raw.schema !== 1 || typeof raw.days !== "object" || raw.days === null) return null;
  const days = {};
  for (const [key, value] of Object.entries(raw.days)) {
    if (isDay(key) && Number.isFinite(value) && value > 0) days[key] = Math.min(Math.round(value), 999);
  }
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    login: str(raw.login, 39),
    generatedAt: validDate(raw.generatedAt) ? raw.generatedAt : null,
    profile: { publicRepos: Number(raw.profile?.publicRepos) || 0, url: ghUrl(raw.profile?.url) },
    days,
    languages: list(raw.languages)
      .filter((l) => typeof l?.name === "string" && Number(l.bytes) > 0)
      .map((l) => ({ name: str(l.name, 40), value: Number(l.bytes) })),
    recent: sanitizeCommits(raw.recent),
    events: sanitizeEvents(raw.events),
  };
}

function sanitizeCommits(list) {
  return (Array.isArray(list) ? list : [])
    .filter((c) => c && validDate(c.date))
    .map((c) => ({ repo: str(c.repo, 100), message: str(c.message, 120), date: c.date, url: ghUrl(c.url) }));
}

function mergeCommits(...lists) {
  const seen = new Set();
  return lists.flat()
    .filter((c) => { const key = c.url || `${c.repo}|${c.date}|${c.message}`; if (seen.has(key)) return false; seen.add(key); return true; })
    .sort((a, b) => b.date.localeCompare(a.date));
}

async function fetchLiveCommits(login) {
  const api = async (path) => {
    const response = await fetch(`https://api.github.com${path}`, {
      headers: { Accept: "application/vnd.github+json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (response.status === 403 || response.status === 429) throw new Error("GitHub-Limit erreicht, bitte später nochmal.");
    if (!response.ok) throw new Error(`GitHub antwortet mit ${response.status}.`);
    return response.json();
  };
  const repos = (await api(`/users/${encodeURIComponent(login)}/repos?type=owner&sort=pushed&per_page=30`))
    .filter((r) => r && !r.fork && !r.private && !r.archived && typeof r.full_name === "string")
    .slice(0, 4);
  const perRepo = await Promise.all(repos.map((r) =>
    api(`/repos/${r.full_name}/commits?author=${encodeURIComponent(login)}&per_page=6`)
      .then((commits) => commits.map((c) => ({
        repo: r.name,
        message: String(c?.commit?.message ?? "").split("\n")[0].trim(),
        date: c?.commit?.author?.date,
        url: c?.html_url,
      })))
      .catch(() => [])));
  return sanitizeCommits(perRepo.flat());
}

function sanitizeEvents(list) {
  return (Array.isArray(list) ? list : [])
    .filter((e) => e && typeof e.type === "string" && validDate(e.date ?? e.created_at))
    .map((e) => {
      const repo = str(typeof e.repo === "string" ? e.repo : e.repo?.name, 140);
      return {
        type: str(e.type, 40),
        repo,
        date: e.date ?? e.created_at,
        url: /^[\w.-]+\/[\w.-]+$/.test(repo) ? `https://github.com/${repo}` : null,
      };
    });
}

function computeStats(days) {
  const keys = Object.keys(days).sort();
  let total = 0, longest = 0, run = 0, prev = null;
  for (const key of keys) {
    total += days[key];
    const t = Date.parse(key);
    run = prev !== null && t - prev === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = t;
  }
  let current = 0;
  let t = utcMidnight(Date.now());
  if (!days[iso(t)]) t -= DAY;
  while (days[iso(t)]) { current++; t -= DAY; }
  return { total, active: keys.length, longest, current };
}

const panel = (cls, title, iconName, meta, ...content) =>
  h("article", { class: `panel ${cls}` },
    h("header", { class: "panel__head" },
      h("h3", { class: "panel__title" }, icon(iconName, "icon icon--sm"), title),
      meta ? h("span", { class: "panel__meta" }, meta) : null,
    ),
    ...content,
  );

let tip;
function showTip(target, content) {
  tip ??= document.body.appendChild(h("div", { class: "viz-tip", role: "tooltip" }));
  tip.replaceChildren(...content);
  tip.hidden = false;
  const rect = target.getBoundingClientRect();
  tip.style.left = `${rect.left + rect.width / 2}px`;
  tip.style.top = `${rect.top}px`;
}
const hideTip = () => { if (tip) tip.hidden = true; };
addEventListener("scroll", hideTip, { passive: true });

function heatmap(days, weeks, stats) {
  const today = utcMidnight(Date.now());
  const dow = (new Date(today).getUTCDay() + 6) % 7;
  const start = today - (dow + (weeks - 1) * 7) * DAY;
  const max = Math.max(1, ...Object.values(days));
  const monthOf = (w) => new Date(start + w * 7 * DAY).getUTCMonth();

  const months = [];
  const cells = [];
  for (let w = 0; w < weeks; w++) {
    const m = monthOf(w);
    const showLabel = w === 0 ? monthOf(Math.min(2, weeks - 1)) === m : m !== monthOf(w - 1);
    months.push(h("span", {}, showLabel ? MONTHS[m] : ""));
    for (let d = 0; d < 7; d++) {
      const t = start + (w * 7 + d) * DAY;
      const count = days[iso(t)] || 0;
      const level = count ? Math.max(1, Math.ceil((count / max) * 4)) : 0;
      cells.push(h("span", {
        class: `heat${t > today ? " is-future" : ""}`,
        dataset: { l: String(level), n: String(count), t: String(t) },
        vars: { "--c": String(w) },
      }));
    }
  }

  const grid = h("div", {
    class: "heatmap",
    role: "img",
    "aria-label": `${stats.total} Commits an ${stats.active} Tagen in den letzten ${weeks} Wochen`,
  }, cells);
  grid.addEventListener("pointerover", (event) => {
    const cell = event.target.closest(".heat");
    if (!cell || cell.classList.contains("is-future")) return hideTip();
    const n = Number(cell.dataset.n);
    showTip(cell, [h("b", {}, n ? `${n} Commit${n === 1 ? "" : "s"}` : "Keine Commits"), ` · ${formatDate(Number(cell.dataset.t), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}`]);
  });
  grid.addEventListener("pointerleave", hideTip);

  const wrap = h("div", { class: `heatmap-wrap${weeks < 30 ? " heatmap-wrap--compact" : ""}` },
    h("div", { class: "heat-grid" },
      h("div", { class: "heat-days", "aria-hidden": "true" }, ["Mo", "", "Mi", "", "Fr", "", ""].map((d) => h("span", {}, d))),
      h("div", {}, h("div", { class: "heat-months", "aria-hidden": "true" }, months), grid),
    ),
  );
  onVisible(grid, () => {
    grid.classList.add("in");
    wrap.scrollLeft = wrap.scrollWidth;
  });
  requestAnimationFrame(() => { wrap.scrollLeft = wrap.scrollWidth; });
  return wrap;
}

function legend() {
  return h("div", { class: "heat-legend" },
    h("span", {}, "Pro Tag, UTC"),
    h("span", { class: "heat-legend__scale" }, "weniger", [0, 1, 2, 3, 4].map((l) => h("span", { class: "heat", dataset: { l: String(l) } })), "mehr"),
  );
}

function miniStats(items) {
  const values = [];
  const el = h("div", { class: "mini-stats" },
    items.map(([label, value]) => {
      const b = h("b", {}, "0");
      values.push([b, value]);
      return h("div", { class: "mini-stat" }, b, h("span", {}, label));
    }),
  );
  onVisible(el, () => values.forEach(([b, v]) => countUp(b, v)));
  return el;
}

function feedList(entries) {
  return h("ul", { class: "feed" },
    entries.map((e) => {
      const body = [
        h("span", { class: "feed__dot", "aria-hidden": "true" }),
        h("span", {}, h("span", { class: "feed__msg" }, e.message), h("span", { class: "feed__repo" }, e.repo)),
        h("time", { class: "feed__time", datetime: e.date, title: formatDate(e.date, { dateStyle: "medium", timeStyle: "short" }) }, relativeTime(e.date)),
      ];
      return h("li", {}, e.url ? link(e.url, ...body) : h("div", {}, ...body));
    }),
  );
}

function eventEntries(events) {
  return events.slice(0, 6).map((e) => ({
    message: `${EVENT_LABELS[e.type] || e.type.replace(/Event$/, "")} ${e.repo.split("/")[1] || e.repo}`,
    repo: e.repo,
    date: e.date,
    url: e.url,
  }));
}

function languagePanel(languages, sourceLabel) {
  const total = languages.reduce((a, l) => a + l.value, 0) || 1;
  const top = languages.slice(0, 5);
  const rest = languages.slice(5).reduce((a, l) => a + l.value, 0);
  const parts = top.map((l, k) => ({ ...l, color: `var(--series-${k + 1})` }));
  if (rest > 0) parts.push({ name: "Andere", value: rest, color: "var(--series-other)" });
  const pct = (v) => (v / total) * 100;
  const fmt = (v) => `${pct(v) < 1 ? "<1" : Math.round(pct(v))} %`;

  const bar = h("div", { class: "lang-bar", role: "img", "aria-label": parts.map((p) => `${p.name} ${fmt(p.value)}`).join(", ") },
    parts.map((p) => {
      const seg = h("span", { vars: { "--w": `${pct(p.value).toFixed(2)}%`, "--lc": p.color } });
      seg.addEventListener("pointerenter", () => showTip(seg, [h("b", {}, p.name), ` · ${fmt(p.value)}`]));
      seg.addEventListener("pointerleave", hideTip);
      return seg;
    }),
  );
  onVisible(bar, () => bar.classList.add("in"));
  return panel("", "Sprachen", "code", sourceLabel,
    bar,
    h("ul", { class: "lang-legend" }, parts.map((p) => h("li", {}, h("i", { vars: { "--lc": p.color } }), p.name, " ", h("b", {}, fmt(p.value))))),
  );
}

function gitGraph() {
  const main = svg("path", { d: "M10 60 H590", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.55, vars: { "--len": 600 } });
  const feat = svg("path", { d: "M120 60 C160 60 160 24 200 24 H360 C400 24 400 60 440 60", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", vars: { "--len": 420 } });
  const fix = svg("path", { d: "M250 60 C280 60 280 96 310 96 H380 C410 96 410 60 440 60", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.7, vars: { "--len": 260 } });
  const dots = [[10, 60], [120, 60], [200, 24], [280, 24], [360, 24], [250, 60], [310, 96], [380, 96], [440, 60], [520, 60], [590, 60]]
    .map(([cx, cy], k) => svg("circle", { cx, cy, r: 6, fill: "var(--surface)", stroke: "currentColor", "stroke-width": 2.5, vars: { "--d": `${0.15 * k}s` } }));
  const el = svg("svg", { class: "gitgraph", viewBox: "0 0 600 120", "aria-hidden": "true", preserveAspectRatio: "xMidYMid meet" }, main, feat, fix, ...dots);
  onVisible(el, () => el.classList.add("in"));
  return el;
}

function nowPanel(profile, tier) {
  const intro = tier === "none"
    ? "Die GitHub-Daten sind gerade nicht verfügbar. Das habe ich zuletzt gebaut, und damit bin ich gerade beschäftigt:"
    : "Das habe ich zuletzt gebaut, und damit bin ich gerade beschäftigt:";
  return panel("", "Aktuell", "clock", null,
    tier === "none" ? gitGraph() : null,
    h("p", { class: "muted" }, intro),
    h("ul", { class: "now-list" }, (profile.now || []).map((item) =>
      h("li", {},
        h("span", { class: "now__icon" }, icon(item.icon || "code", "icon icon--sm")),
        h("span", {}, h("b", {}, item.title), text(item.text)),
      ))),
  );
}

export async function initActivity({ profile, projects }) {
  const root = $("#activity");
  if (!root) return null;
  const login = /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(profile.github?.login || "") ? profile.github.login : null;

  let data = null;
  try {
    const response = await fetch("data/github.json", { cache: "no-cache" });
    if (response.ok) data = sanitize(await response.json());
  } catch {
    data = null;
  }

  const stats = data ? computeStats(data.days) : null;
  const tier = !stats || stats.active === 0 ? "none" : stats.active >= (profile.github?.richActiveDays ?? 40) ? "rich" : "sparse";
  const children = [];
  let feedHost = null;

  if (tier !== "none") {
    const weeks = tier === "rich" ? 53 : 17;
    children.push(panel("", "Commits", "branch", tier === "rich" ? "letzte 12 Monate" : "letzte 4 Monate",
      heatmap(data.days, weeks, stats),
      legend(),
      miniStats([
        ["Commits (12 Monate)", stats.total],
        ["aktive Tage", stats.active],
        ["längste Serie (Tage)", stats.longest],
        ["öffentliche Repos", data.profile.publicRepos],
      ]),
    ));
    feedHost = h("div");
    const entries = data.recent.length ? data.recent.slice(0, 6) : eventEntries(data.events);
    feedHost.append(entries.length ? feedList(entries) : h("p", { class: "muted" }, "Noch keine öffentlichen Commits."));
    children.push(panel("", "Zuletzt", "terminal", data.recent.length ? "Commits" : "Events", feedHost));
  }

  if (tier !== "rich") children.push(nowPanel(profile, tier));

  if (data?.languages.length) {
    children.push(languagePanel(data.languages, "öffentliche Repos · Bytes"));
  } else {
    const langs = ["TypeScript", "JavaScript", "Java", "HTML & CSS", "SQL"];
    const counts = langs
      .map((name) => ({ name, value: projects.filter((p) => p.status !== "placeholder" && p.tags?.includes(name)).length }))
      .filter((l) => l.value > 0)
      .sort((a, b) => b.value - a.value);
    if (counts.length) children.push(languagePanel(counts, "nach Projekten"));
  }

  const stand = h("span", {},
    data?.generatedAt ? `Stand: ${formatDate(data.generatedAt, { dateStyle: "medium", timeStyle: "short" })}` : "Kein Snapshot vorhanden",
    " · Quelle: GitHub REST API",
  );
  const liveBtn = login
    ? h("button", {
        class: "btn btn--ghost btn--sm", type: "button",
        title: "Lädt die neuesten öffentlichen Commits direkt von api.github.com. Dabei wird deine IP-Adresse an GitHub übertragen.",
      }, icon("refresh", "icon icon--sm"), "Live aktualisieren")
    : null;
  children.push(h("div", { class: "activity__foot panel--span" },
    stand,
    h("span", { class: "pd__links" },
      liveBtn ? h("span", { class: "privacy-hint" }, "Verbindet deinen Browser mit api.github.com") : null,
      liveBtn,
      login ? (() => { const a = link(`https://github.com/${login}`, icon("external", "icon icon--sm"), `github.com/${login}`); a.classList?.add("btn", "btn--ghost", "btn--sm"); return a; })() : null,
    ),
  ));

  liveBtn?.addEventListener("click", async () => {
    liveBtn.setAttribute("aria-disabled", "true");
    try {
      const commits = mergeCommits(await fetchLiveCommits(login), data?.recent || []).slice(0, 6);
      if (!feedHost) {
        feedHost = h("div");
        root.insertBefore(panel("", "Zuletzt", "terminal", "Commits · live", feedHost), root.lastElementChild);
      }
      feedHost.replaceChildren(commits.length ? feedList(commits) : h("p", { class: "muted" }, "Noch keine öffentlichen Commits."));
      feedHost.closest(".panel")?.querySelector(".panel__meta")?.replaceChildren("Commits · live");
      stand.replaceChildren("Live: gerade eben · Quelle: GitHub REST API");
    } catch (error) {
      stand.replaceChildren(error.message || "GitHub ist gerade nicht erreichbar.");
    } finally {
      liveBtn.removeAttribute("aria-disabled");
    }
  });

  root.replaceChildren(...children);
  root.setAttribute("aria-busy", "false");
  emit("pf:github", { ...stats, generatedAt: data?.generatedAt ?? null });
  return stats;
}
