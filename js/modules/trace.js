// Zeigt, was zusammengehört: Kenntnis -> Projekte und Stationen, und umgekehrt. Alles andere tritt zurück.
export default function trace(area) {
  const users = [...area.querySelectorAll("[data-in]")];
  const items = [...area.querySelectorAll("[data-id]")];
  const all = [...users, ...items, ...[...area.querySelectorAll("dd span")]];
  let pinned = null;

  function show(el) {
    const id = el?.dataset.id;
    const hits = !el ? [] : id
      ? users.filter((u) => u.dataset.in.split(" ").includes(id))
      : items.filter((i) => el.dataset.in.split(" ").includes(i.dataset.id));
    area.classList.toggle("tracing", hits.length > 0);
    for (const x of all) x.classList.toggle("hit", x === el || hits.includes(x));
  }
  function pin(el) {
    pinned = el;
    for (const u of users) u.setAttribute("aria-pressed", String(u === el));
    show(el);
  }

  for (const el of [...users, ...items]) {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(el); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(pinned); });
  }
  for (const u of users) u.addEventListener("click", () => pin(pinned === u ? null : u));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && pinned) pin(null); });
  addEventListener("trace", ({ detail }) => pin(users.find((u) => u.textContent === detail) ?? null));
}
