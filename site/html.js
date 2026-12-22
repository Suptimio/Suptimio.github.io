// Vorlagen als Tagged Template: html`<p>${text}</p>` maskiert text, verschachteltes html`…` und Listen bleiben erhalten.
class Markup extends String {}

const ESCAPE = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const render = (value) => {
  if (value === null || value === undefined || value === false) return "";
  if (Array.isArray(value)) return value.map(render).join("");
  return value instanceof Markup ? value.toString() : String(value).replace(/[&<>"]/g, (c) => ESCAPE[c]);
};

export const html = (strings, ...values) => new Markup(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));
