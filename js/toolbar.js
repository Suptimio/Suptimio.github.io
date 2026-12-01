import { $, $$, emit, h, icon } from "./util.js";

export function initToolbar({ projects, categories, statusLabels, openProject }) {
  const toolbar = $("#toolbar");
  const burger = $("#burger");
  const trigger = $("#projects-trigger");
  const mega = $("#projects-menu");

  const groups = categories
    .map((cat) => ({ cat, items: projects.filter((p) => p.category === cat.id) }))
    .filter((g) => g.items.length);

  mega.replaceChildren(
    h("a", { class: "mega__all", href: "#projekte", onclick: () => closeAll() },
      h("span", {}, `Alle Projekte ansehen (${projects.length})`), icon("arrow-right", "icon icon--sm")),
    h("div", { class: "mega__grid" },
      groups.map(({ cat, items }) =>
        h("div", { class: "mega__group" },
          h("h4", {}, icon(cat.icon, "icon icon--sm"), cat.label),
          h("ul", {},
            items.map((p) =>
              h("li", {},
                h("a", {
                  class: `mega__item${p.status === "placeholder" ? " is-placeholder" : ""}`,
                  href: `#/projekt/${p.id}`,
                  onclick: (event) => {
                    event.preventDefault();
                    closeAll();
                    openProject(p.id);
                  },
                }, h("span", {}, p.title), h("small", {}, statusLabels[p.status] || "")),
              ),
            ),
          ),
        ),
      ),
    ),
  );

  const setMega = (open) => {
    mega.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) emit("pf:popover", "projects");
  };
  const setBurger = (open) => {
    toolbar.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
    if (!open) setMega(false);
    else emit("pf:popover", "burger");
  };
  const closeAll = () => {
    setMega(false);
    setBurger(false);
  };

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    setMega(mega.hidden);
  });
  burger.addEventListener("click", (event) => {
    event.stopPropagation();
    setBurger(!toolbar.classList.contains("is-open"));
  });
  for (const a of $$(".nav__link[href]", toolbar)) a.addEventListener("click", closeAll);
  document.addEventListener("click", (event) => {
    if (!toolbar.contains(event.target)) closeAll();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!mega.hidden) {
      setMega(false);
      trigger.focus();
    } else if (toolbar.classList.contains("is-open")) {
      setBurger(false);
      burger.focus();
    }
  });
  document.addEventListener("pf:popover", (event) => {
    if (event.detail === "color") closeAll();
  });

  mega.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const items = $$("a", mega);
    const index = items.indexOf(document.activeElement);
    const next = items[(index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    next?.focus();
    event.preventDefault();
  });

  const links = $$("[data-section]", toolbar);
  const sections = links.map((l) => document.getElementById(l.dataset.section)).filter(Boolean);
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const l of links) l.classList.toggle("is-active", l.dataset.section === entry.target.id);
        emit("pf:section", entry.target.id);
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  sections.forEach((s) => observer.observe(s));
  const hero = $("#top");
  if (hero) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) links.forEach((l) => l.classList.remove("is-active"));
    }, { rootMargin: "-45% 0px -50% 0px" }).observe(hero);
  }

  const progress = $(".scroll-progress span");
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const ratio = max > 0 ? scrollY / max : 0;
    progress?.style.setProperty("--progress", ratio.toFixed(4));
    toolbar.classList.toggle("is-scrolled", scrollY > 24);
  };
  addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();

  return { closeAll };
}
