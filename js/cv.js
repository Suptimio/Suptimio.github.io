import { $, h } from "./util.js";

// Der Lebenslauf für Ausdruck und PDF, aus denselben Daten wie die Seite. Nur beim Drucken sichtbar (css/print.css).
export function initCv({ profile, projects }) {
  const { email, github, linkedin } = profile.contact;
  const rows = (items) => h("dl", {}, items.map(([left, title, ...more]) =>
    h("div", {}, h("dt", {}, left), h("dd", {}, h("b", {}, title), more.map((m) => h("span", {}, m))))));
  $("#cv").replaceChildren(
    h("h1", {}, profile.name),
    h("p", {}, "Ich studiere Software Engineering in Heilbronn und suche eine Stelle als Werkstudent und ein Thema für meine Bachelorarbeit."),
    h("p", { class: "cv__contact" }, h("a", { href: `mailto:${email}` }, email), h("a", { href: github }, github), h("a", { href: linkedin }, linkedin)),
    h("h2", {}, "Werdegang"),
    rows(profile.timeline.map((t) => [t.when, t.what, t.where])),
    h("h2", {}, "Projekte"),
    rows(projects.map((p) => [p.title, p.cv, p.tags.slice(0, 7).join(", ")])),
    h("h2", {}, "Kenntnisse"),
    h("dl", {}, profile.skills.map((s) => h("div", {}, h("dt", {}, s.group), h("dd", {}, s.items.join(", ")))),
      h("div", {}, h("dt", {}, "Gesprochen"), h("dd", {}, profile.facts.find((f) => f.label === "Sprachen").value))),
  );
}
