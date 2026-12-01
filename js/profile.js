import { $, $$, copyText, h, icon, isPlaceholder, link, on, richText, text } from "./util.js";
import { countUp, observeReveal, onVisible } from "./scroll-fx.js";

export const realEmail = (email) => typeof email === "string" && /^[^\s@[\]]+@[^\s@[\]]+\.[a-z]{2,}$/i.test(email);

function contactButtons(profile, { primary = false } = {}) {
  const { email, github, linkedin, cv } = profile.contact || {};
  const buttons = [];
  if (realEmail(email)) {
    const mail = link(`mailto:${email}`, icon("mail", "icon icon--sm"), "E-Mail schreiben");
    mail.className = `btn ${primary ? "btn--primary" : "btn--ghost"}`;
    buttons.push(mail);
    buttons.push(h("button", {
      class: "btn btn--ghost", type: "button", title: "Adresse kopieren",
      onclick: async (event) => {
        const btn = event.currentTarget;
        const ok = await copyText(email);
        btn.replaceChildren(icon(ok ? "check" : "copy", "icon icon--sm"), ok ? "Kopiert" : email);
        clearTimeout(btn.resetTimer);
        btn.resetTimer = setTimeout(() => btn.replaceChildren(icon("copy", "icon icon--sm"), "Kopieren"), 2200);
      },
    }, icon("copy", "icon icon--sm"), "Kopieren"));
  }
  if (cv) {
    const a = link(cv, icon("file", "icon icon--sm"), "Lebenslauf (PDF)");
    a.className = "btn btn--ghost";
    buttons.push(a);
  }
  if (github) {
    const a = link(github, icon("code", "icon icon--sm"), "GitHub");
    a.className = "btn btn--ghost";
    buttons.push(a);
  }
  if (linkedin) {
    const a = link(linkedin, icon("briefcase", "icon icon--sm"), "LinkedIn");
    a.className = "btn btn--ghost";
    buttons.push(a);
  }
  if (!realEmail(email)) {
    buttons.push(h("span", { class: "btn btn--ghost ph", "aria-disabled": "true", title: "Platzhalter: E-Mail in data/profile.js eintragen" }, icon("mail", "icon icon--sm"), "[PLATZHALTER: E-Mail]"));
  }
  return buttons;
}

export function initProfile(profile, { projects, onSkill }) {
  for (const el of $$("[data-bind]")) {
    const value = profile[el.dataset.bind];
    if (typeof value !== "string") continue;
    el.textContent = value;
    if (isPlaceholder(value)) el.classList.add("ph");
  }
  const brandName = $(".brand__name");
  if (brandName && profile.handle) brandName.textContent = profile.handle;

  const typer = $("#typer");
  if (typer && profile.roleWords?.length) {
    typer.dataset.words = profile.roleWords.join("|");
    typer.textContent = profile.roleWords[0];
  }

  $("#about-text")?.replaceChildren(...(profile.about || []).map((p) => (isPlaceholder(p) ? text(p, "p") : richText(p, "p"))));
  $("#facts")?.replaceChildren(...(profile.facts || []).map((f) => h("div", {}, h("dt", {}, f.label), text(f.value, "dd"))));
  $("#about-actions")?.replaceChildren(...contactButtons(profile));
  $("#contact-actions")?.replaceChildren(...contactButtons(profile, { primary: true }));

  $("#timeline")?.replaceChildren(...(profile.timeline || []).map((t) =>
    h("li", {}, text(t.when, "div", "timeline__when"), text(t.what, "div", "timeline__what"), text(t.where, "div", "timeline__where")),
  ));

  const usable = projects.filter((p) => p.status !== "placeholder");
  const skillsHost = $("#skills");
  if (skillsHost) {
    skillsHost.replaceChildren(...(profile.skills || []).map((group) =>
      h("div", { class: "skill-group reveal" },
        h("h4", {}, group.group),
        h("ul", {}, group.items.map((skill) => {
          const n = usable.filter((p) => p.tags?.includes(skill)).length;
          if (!n) return h("li", {}, h("span", { class: "skill skill--static", title: "Aus Studium und Praxis" }, skill));
          return h("li", {},
            h("button", {
              class: "skill", type: "button",
              title: `${n} Projekt${n === 1 ? "" : "e"} mit ${skill} anzeigen`,
              onclick: () => onSkill(skill),
            }, skill, h("small", {}, String(n))),
          );
        })),
      ),
    ));
    observeReveal($$(".skill-group", skillsHost));
  }

  const tags = new Set(usable.flatMap((p) => p.tags || []));
  const statsHost = $("#stats");
  const commitValue = h("span", {}, "–");
  const items = [
    [usable.length, "Projekte"],
    [projects.filter((p) => p.demo).length, "Live-Demos im Browser"],
    [tags.size, "Technologien"],
    [null, "Commits (12 Monate, öffentlich)", commitValue],
  ];
  const counters = [];
  statsHost?.replaceChildren(...items.map(([value, label, custom]) => {
    const valueEl = custom || h("span", {}, "0");
    if (!custom) counters.push([valueEl, value]);
    return h("div", { class: "stat" }, h("div", { class: "stat__value" }, valueEl), h("div", { class: "stat__label" }, label));
  }));
  if (statsHost) onVisible(statsHost, () => counters.forEach(([el, v]) => countUp(el, v)));
  on("pf:github", (stats) => {
    if (!stats || !statsHost) return;
    onVisible(statsHost, () => countUp(commitValue, stats.total));
  });

  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
}
