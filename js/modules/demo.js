import { projects } from "../../content/projects.js";

// Wie tief steckt diese Seite in sich selbst? Jede Ebene braucht ihre eigene Adresse, sonst blockiert der Browser sie als Endlosschleife.
const depth = Number(new URLSearchParams(location.search).get("ebene")) || 0;
// Verweise nach draußen lassen sich nicht einbetten, sie öffnen einen neuen Tab.
if (depth) document.querySelectorAll('a:not([href^="#"], [href^="mailto:"])').forEach((a) => { a.target = "_blank"; });

// Startet die echte Anwendung im iframe, ohne Zugriff auf diese Seite.
export default function demo(button) {
  const { title, demo: { src, sandbox, allow, theme, nested } } = projects.find((p) => p.id === button.dataset.demo);
  if (nested && depth) button.textContent = `Ebene ${depth + 1} öffnen`;
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.setAttribute("sandbox", sandbox);
    if (allow) frame.allow = allow;
    if (nested) frame.src = `${src}?ebene=${depth + 1}&theme=${document.documentElement.dataset.theme}`;
    else frame.src = theme ? `${src}#theme=${document.documentElement.dataset.theme}&autoplay=1` : src;
    frame.addEventListener("load", () => {
      frame.focus({ preventScroll: true });
      frame.contentWindow.postMessage({ type: "portfolio-demo-visible" }, "*");
    });
    const shot = button.closest(".shot");
    shot.classList.add("running");
    shot.replaceChildren(frame);
    // Die Demo braucht mehr Platz als das Bild, der Text rutscht darunter. Sie selbst bleibt im Blick.
    shot.scrollIntoView({ block: "center", behavior: "instant" });
  });
  button.hidden = false;
}
