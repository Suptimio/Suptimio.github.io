// Was sich auf der Karte bewegt: der Wanderer, der Zug und die Boote. Jedes ist ein kleines Element, das nur verschoben wird.
export function createLife(root, { width, height, plan, land, random, inFlat }) {
  const make = (className) => { const el = document.createElement("i"); el.className = className; root.append(el); return el; };
  const put = (el, x, y, angle = 0) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`; };
  root.replaceChildren();

  const { trail, rail, coast } = plan;
  const hiker = trail && make("hiker"), wagons = rail ? Array.from({ length: 6 }, (_, i) => make(i ? "wagon" : "wagon engine")) : [];
  let walked = 0, pace = 0;
  // Welcher Punkt des Wegs gehört zur Bildmitte?
  const goal = () => {
    const y = scrollY + innerHeight * 0.52, i = trail.path.findIndex((p) => p[1] >= y);
    return i < 0 ? trail.length : trail.miles[i];
  };
  const stand = () => { const p = trail.at(walked); put(hiker, p.x, p.y); };

  const sea = height - coast;
  const boats = sea > 200 ? Array.from({ length: width < 700 ? 3 : 6 }, () => ({
    el: make("boat"), x: width * (0.1 + 0.8 * random()), y: coast + sea * (0.25 + 0.65 * random()), way: random() * 6.28, speed: 0.22 + 0.2 * random(),
  })) : [];
  const deep = (x, y) => x > 20 && x < width - 20 && y < height - 20 && land.height(x, y) < -30 && !inFlat(x, y, 12);
  for (const b of boats) for (let n = 0; n < 60 && !deep(b.x, b.y); n += 1) { b.x = width * random(); b.y = coast + sea * random(); }

  for (const b of boats) put(b.el, b.x, b.y, b.way);
  for (const el of wagons) el.hidden = true;
  if (trail) { walked = goal(); stand(); }
  const drive = (now) => {
    // Alle 16 Sekunden fährt einer, abwechselnd hin und zurück.
    const trip = Math.floor(now / 16000), t = (now % 16000) / 13000, back = trip % 2, long = rail.length + 220;
    const front = t < 1 ? t * t * (3 - 2 * t) * long : long;
    wagons.forEach((el, i) => {
      const far = front - i * 21, p = rail.at(back ? rail.length - far : far);
      el.hidden = far < 0 || far > rail.length;
      if (!el.hidden) put(el, p.x, p.y, p.angle);
    });
  };
  const shown = (top, bottom) => bottom > scrollY && top < scrollY + innerHeight;
  const railTop = rail ? Math.min(...rail.path.map((p) => p[1])) : 0, railBottom = rail ? Math.max(...rail.path.map((p) => p[1])) : 0;

  return {
    step(now, pointer) {
      if (trail) {
        const gap = goal() - walked;
        pace += (Math.max(-60, Math.min(60, gap * 0.09)) - pace) * 0.2;
        walked += pace;
        if (Math.abs(gap) > 4000) walked = goal();
        stand();
      }
      if (rail && shown(railTop, railBottom)) drive(now);
      if (shown(coast, height)) for (const b of boats) {
        // Kurs: ein wenig Laune, weg vom Ufer, und zum Zeiger, wenn der auf dem Wasser ist.
        let turn = (random() - 0.5) * 0.05;
        if (pointer && pointer.y > coast + 40) turn += 0.03 * Math.sin(Math.atan2(pointer.y - b.y, pointer.x - b.x) - b.way);
        const look = (a) => deep(b.x + 46 * Math.cos(b.way + a), b.y + 46 * Math.sin(b.way + a));
        if (!look(0)) turn += look(0.8) ? 0.05 : -0.05;
        b.way += turn;
        const x = b.x + b.speed * Math.cos(b.way), y = b.y + b.speed * Math.sin(b.way);
        if (deep(x, y) || !deep(b.x, b.y)) { b.x = x; b.y = y; }
        put(b.el, b.x, b.y, b.way);
      }
    },
    still() {
      if (trail) { walked = goal(); stand(); }
      if (rail) drive(6500);
      for (const b of boats) put(b.el, b.x, b.y, b.way);
    },
    altitude() {
      const p = trail ? trail.at(walked) : { x: width / 2, y: scrollY + innerHeight / 2 };
      return Math.max(0, land.height(p.x, p.y));
    },
  };
}
