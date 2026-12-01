import { $, emit, h, hashString, icon, link, reducedMotion, svg, text } from "./util.js";
import { tilt } from "./scroll-fx.js";

const DEFAULT_SANDBOX = "allow-scripts";
const PLACEHOLDER_DEMO = "demos/placeholder/index.html";
const LOAD_TIMEOUT = 15000;

function glyph(id) {
  const hash = hashString(id);
  const rects = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      if ((hash >> (y * 3 + x)) & 1) {
        rects.push(svg("rect", { x: x * 8, y: y * 8, width: 7, height: 7, rx: 1.6 }));
        if (x < 2) rects.push(svg("rect", { x: (4 - x) * 8, y: y * 8, width: 7, height: 7, rx: 1.6 }));
      }
    }
  }
  return svg("svg", { class: "card__glyph", viewBox: "0 0 39 39", fill: "currentColor", "aria-hidden": "true" }, ...rects);
}

function preview(p) {
  const url = p.preview && demoUrl(p.preview);
  if (!url) return null;
  const frame = h("div", { class: "card__preview", "aria-hidden": "true" },
    h("span", { class: "card__preview-bar" }, h("i"), h("i"), h("i")),
    h("img", {
      src: url.href, alt: "", loading: "lazy", decoding: "async", width: 1280, height: 800,
      onerror: () => frame.remove(),
    }),
  );
  return frame;
}

let corsCheck = null;
function sandboxSupported(url) {
  corsCheck ??= fetch(url.href.split("#")[0], { method: "HEAD", cache: "no-store" })
    .then((res) => res.headers.has("access-control-allow-origin"))
    .catch(() => true);
  return corsCheck;
}

function demoUrl(src) {
  try {
    const url = new URL(src, location.href);
    return url.origin === location.origin ? url : null;
  } catch {
    return null;
  }
}

export function initProjects({ projects, categories, statusLabels }) {
  const grid = $("#projects-grid");
  const filters = $("#filters");
  const note = $("#filter-note");
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  let activeCategory = "all";
  let activeTag = null;

  const cards = projects.map((p) => {
    const cat = catById[p.category] || { label: p.category, icon: "layers" };
    const placeholder = p.status === "placeholder";
    const card = h("a", {
      class: `card${p.featured ? " card--wide" : ""}${placeholder ? " card--placeholder" : ""}${p.preview ? " has-preview" : ""}`,
      href: `#/projekt/${p.id}`,
      dataset: { id: p.id, category: p.category },
      "aria-label": `${p.title}: ${statusLabels[p.status] || ""}. Details und Demo öffnen`,
      onclick: (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        open(p.id);
      },
    },
      h("div", { class: "card__skeleton", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i")),
      preview(p),
      h("div", { class: "card__content" },
        h("div", { class: "card__top" },
          h("span", { class: "badge" }, icon(cat.icon, "icon icon--sm"), cat.label),
          h("span", { class: "badge badge--status", dataset: { status: p.status } }, statusLabels[p.status] || p.status),
          p.preview ? null : glyph(p.id),
        ),
        h("h3", { class: "card__title" }, p.title),
        text(p.summary, "p", "card__summary"),
        p.tags?.length ? h("div", { class: "card__tags" }, p.tags.slice(0, 4).map((t) => h("span", { class: "tag" }, t))) : null,
        h("div", { class: "card__foot" },
          h("span", {}, p.year ? String(p.year) : ""),
          h("span", { class: "card__cta" }, placeholder ? "Ansehen" : p.demo ? "Bauen & starten" : "Details", icon("arrow-right", "icon icon--sm")),
        ),
      ),
    );
    tilt(card, { max: 3 });
    return card;
  });
  grid.replaceChildren(...cards);

  const buildObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((e) => e.isIntersecting);
    visible.forEach((entry, k) => {
      setTimeout(() => entry.target.classList.add("is-built"), reducedMotion() ? 0 : 120 + k * 110);
      buildObserver.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  cards.forEach((c) => (reducedMotion() ? c.classList.add("is-built") : buildObserver.observe(c)));

  const count = (id) => projects.filter((p) => id === "all" || p.category === id).length;
  const chips = [{ id: "all", label: "Alle" }, ...categories.filter((c) => count(c.id))].map((c) =>
    h("button", {
      class: "chip", type: "button", dataset: { filter: c.id }, "aria-pressed": String(c.id === "all"),
      onclick: () => setFilter(c.id, null),
    }, c.label, h("span", { class: "chip__count" }, String(count(c.id)))),
  );
  filters.replaceChildren(...chips);

  function setFilter(category, tag) {
    activeCategory = category;
    activeTag = tag;
    for (const chip of chips) chip.setAttribute("aria-pressed", String(chip.dataset.filter === category && !tag));
    let shown = 0;
    for (const card of cards) {
      const p = byId[card.dataset.id];
      const match = (category === "all" || p.category === category) && (!tag || p.tags?.includes(tag));
      card.classList.toggle("is-hidden", !match);
      if (match) {
        shown++;
        card.classList.add("is-built");
      }
    }
    if (tag) {
      note.hidden = false;
      note.replaceChildren(
        h("span", {}, shown ? `${shown} Projekt${shown === 1 ? "" : "e"} mit „${tag}“` : `Keine Projekte mit „${tag}“ in dieser Auswahl.`),
        h("button", { type: "button", onclick: () => setFilter("all", null) }, "Filter entfernen"),
      );
    } else {
      note.hidden = true;
    }
  }

  const dialog = $("#project-dialog");
  const info = $("#pd-info");
  const log = $("#buildlog");
  const frameHost = $("#stage-frame");
  const stage = $("#stage");
  const newTab = $("#stage-newtab");
  const variantBar = $("#stage-variants");
  let current = null;
  let currentVariant = 0;

  const variantsOf = (p) => (p.demo ? (p.demo.variants?.length ? p.demo.variants : [{ label: "Demo", src: p.demo.src }]) : []);

  function renderVariants(p) {
    const variants = variantsOf(p);
    variantBar.hidden = variants.length < 2;
    variantBar.replaceChildren(...(variants.length < 2 ? [] : variants.map((v, k) =>
      h("button", { type: "button", "aria-pressed": String(k === currentVariant), onclick: () => { currentVariant = k; renderVariants(p); run(p); } }, v.label))));
  }

  const fileLink = (m) => {
    const url = demoUrl(m.href);
    if (!url) return null;
    return h("a", { class: `btn btn--ghost btn--sm${m.spoiler ? " pd__spoiler" : ""}`, href: url.href, target: "_blank", rel: "noopener" },
      icon(m.icon || "file", "icon icon--sm"), m.label);
  };
  let runToken = 0;
  let openedFromPage = false;

  function renderInfo(p) {
    const cat = catById[p.category] || { label: p.category };
    $("#pd-category").replaceChildren(icon(cat.icon || "layers", "icon icon--sm"), cat.label);
    const status = $("#pd-status");
    status.textContent = statusLabels[p.status] || p.status;
    status.dataset.status = p.status;
    $("#pd-title").textContent = p.title;

    const section = (title, ...content) => {
      const nodes = content.flat().filter(Boolean);
      return nodes.length ? [h("h3", {}, title), ...nodes] : [];
    };
    info.replaceChildren(
      ...section("Worum geht's", (p.description || [p.summary]).map((d) => text(d, "p"))),
      ...section("Was drinsteckt", p.highlights?.length ? h("ul", {}, p.highlights.map((x) => text(x, "li"))) : null),
      ...section("Rolle", p.role ? text(p.role, "p") : null),
      ...section("Technologien", p.tags?.length ? h("div", { class: "card__tags" }, p.tags.map((t) => h("span", { class: "tag" }, t))) : null),
      ...section("Material", p.materials?.length ? h("div", { class: "pd__links" }, p.materials.map(fileLink)) : null),
      ...section(p.galleryTitle || "Bilder", p.gallery?.length
        ? h("div", { class: "pd__gallery" }, p.gallery.map((g) => {
            const url = demoUrl(g.src);
            return url ? h("a", { href: url.href, target: "_blank", rel: "noopener", title: g.caption },
              h("img", { src: url.href, alt: g.caption || "", loading: "lazy", decoding: "async" }),
              g.caption ? h("span", {}, g.caption) : null) : null;
          }))
        : null),
      ...section("Links", p.links?.length
        ? h("div", { class: "pd__links" }, p.links.map((l) => {
            const a = link(l.href, icon("external", "icon icon--sm"), l.label);
            a.classList?.add("btn", "btn--ghost", "btn--sm");
            return a;
          }))
        : p.materials?.length ? null : h("p", {}, "Noch kein öffentlicher Link.")),
      p.note ? text(p.note, "p", "pd__note") : null,
    );
  }

  const line = (content, cls = "") => {
    const el = h("p", { class: cls }, content);
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? 0 : ms));

  async function run(p) {
    const token = ++runToken;
    const alive = () => token === runToken && dialog.open;
    const variant = variantsOf(p)[currentVariant] || variantsOf(p)[0];
    const demo = variant && demoUrl(variant.src) ? { ...p.demo, ...variant } : null;
    const src = demo ? demoUrl(demo.src) : demoUrl(`${PLACEHOLDER_DEMO}#${encodeURIComponent(p.title)}`);
    const hashParams = new URLSearchParams();
    if (demo?.themeHash) hashParams.set("theme", document.documentElement.dataset.theme);
    if (demo?.autoplay && !reducedMotion()) hashParams.set("autoplay", "1");
    if (demo && [...hashParams].length) src.hash = hashParams.toString();

    frameHost.replaceChildren();
    log.replaceChildren();
    log.classList.remove("is-done");
    $("#stage-url").textContent = src.pathname.replace(/^.*?\/demos\//, "demos/");
    newTab.href = src.href;
    newTab.hidden = !demo;

    line(`build-replay · ${p.id}`, "b-head");
    line(demo ? "Startet die vorgebaute Demo in einer Sandbox, ohne Zugriff auf diese Seite." : "Für dieses Projekt gibt es noch keine Demo. Es wird ein Platzhalter gestartet.", "b-dim");

    const strict = demo ? await sandboxSupported(src) : true;
    if (!alive()) return;
    let sandbox = demo?.sandbox || DEFAULT_SANDBOX;
    if (!strict) {
      sandbox += " allow-same-origin";
      line("Hinweis: Dieser Server sendet keine CORS-Header (z. B. VS Code Live Server). Die Demo läuft daher ohne Herkunfts-Trennung. Mit „npm run dev“ und auf GitHub Pages bleibt sie strikt abgeschottet.", "b-warn");
    }

    const started = performance.now();
    const iframe = h("iframe", {
      title: `Live-Demo: ${p.title}`,
      sandbox,
      allow: demo?.allow || null,
      referrerpolicy: "no-referrer",
      loading: "eager",
    });
    const loaded = new Promise((resolve) => {
      iframe.addEventListener("load", () => resolve(true), { once: true });
      setTimeout(() => resolve(false), LOAD_TIMEOUT);
    });
    iframe.src = src.href;
    frameHost.append(iframe);

    const steps = p.build?.length ? p.build : ["npm ci", "npm run build"];
    for (const step of steps) {
      await sleep(260);
      if (!alive()) return;
      if (step.startsWith("#")) { line(step, "b-dim"); continue; }
      line(step, "b-cmd");
      const bar = line("", "b-bar");
      const width = 24;
      for (let k = 1; k <= width; k += 3) {
        await sleep(18);
        if (!alive()) return;
        bar.textContent = `${"█".repeat(k)}${"░".repeat(width - k)}`;
      }
      bar.textContent = `${"█".repeat(width)}  ✓`;
    }
    await sleep(200);
    if (!alive()) return;
    line("serve → sandbox iframe", "b-cmd");
    const ok = await loaded;
    if (!alive()) return;
    if (!ok) {
      line("✗ Die Demo hat nicht rechtzeitig geantwortet.", "b-err");
      log.append(h("div", { class: "buildlog__actions" },
        h("button", { class: "btn btn--ghost btn--sm", type: "button", onclick: () => run(p) }, icon("refresh", "icon icon--sm"), "Nochmal versuchen"),
      ));
      return;
    }
    line(`✓ ready in ${Math.round(performance.now() - started)} ms`, "b-ok");
    await sleep(450);
    if (!alive()) return;
    log.classList.add("is-done");
    iframe.contentWindow?.postMessage({ type: "portfolio-demo-visible" }, "*");
    emit("pf:demo", p.id);
  }

  function open(id, { fromHash = false } = {}) {
    const p = byId[id];
    if (!p) return false;
    if (current?.id !== p.id) currentVariant = 0;
    current = p;
    renderInfo(p);
    renderVariants(p);
    if (!dialog.open) {
      dialog.classList.remove("is-closing");
      dialog.showModal();
    }
    const hash = `#/projekt/${p.id}`;
    if (!fromHash && location.hash !== hash) {
      history.pushState({ project: p.id }, "", hash);
      openedFromPage = true;
    }
    run(p);
    $("#pd-close").focus();
    return true;
  }

  function close({ fromHash = false } = {}) {
    if (!dialog.open) return;
    runToken++;
    const finish = () => {
      dialog.close();
      dialog.classList.remove("is-closing");
      frameHost.replaceChildren();
      log.replaceChildren();
    };
    if (reducedMotion()) finish();
    else {
      dialog.classList.add("is-closing");
      setTimeout(finish, 220);
    }
    if (!fromHash && location.hash.startsWith("#/projekt/")) {
      if (openedFromPage) history.back();
      else history.replaceState(null, "", "#projekte");
    }
    openedFromPage = false;
    const card = cards.find((c) => c.dataset.id === current?.id);
    current = null;
    card?.focus({ preventScroll: true });
  }

  $("#pd-close").addEventListener("click", () => close());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  $("#stage-rebuild").addEventListener("click", () => current && run(current));
  const fullBtn = $("#stage-full");
  if (!stage.requestFullscreen) fullBtn.hidden = true;
  fullBtn.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else stage.requestFullscreen?.().catch(() => {});
  });

  document.addEventListener("pf:theme", (event) => {
    const frame = $("iframe", frameHost);
    frame?.contentWindow?.postMessage({ type: "portfolio-theme", theme: event.detail }, "*");
  });

  const fromHash = () => {
    const match = location.hash.match(/^#\/projekt\/([a-z0-9-]+)$/);
    if (match) open(match[1], { fromHash: true });
    else if (dialog.open) close({ fromHash: true });
  };
  addEventListener("hashchange", fromHash);
  addEventListener("popstate", fromHash);
  fromHash();

  return { open, close, setFilter, filterByTag: (tag) => setFilter("all", tag) };
}
