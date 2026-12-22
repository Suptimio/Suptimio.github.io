import { projects } from "../../content/projects.js";

// Startet die echte Anwendung im iframe, ohne Zugriff auf diese Seite.
export default function demo(button) {
  const { title, demo: { src, sandbox, allow, theme } } = projects.find((p) => p.id === button.dataset.demo);
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.setAttribute("sandbox", sandbox);
    if (allow) frame.allow = allow;
    frame.src = theme ? `${src}#theme=${document.documentElement.dataset.theme}&autoplay=1` : src;
    frame.addEventListener("load", () => {
      frame.focus({ preventScroll: true });
      frame.contentWindow.postMessage({ type: "portfolio-demo-visible" }, "*");
    });
    const shot = button.closest(".shot");
    shot.classList.add("running");
    shot.replaceChildren(frame);
  });
  button.hidden = false;
}
