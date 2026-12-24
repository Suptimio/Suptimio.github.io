import { contours } from "./contour.js";

const INTERVAL = 40, BOLD = 200;

// Zeichnet alles mit scharfen Kanten auf ein Kartenstück. ctx ist so verschoben, dass Seitenkoordinaten gelten.
// Bei jedem yield darf der Aufrufer Pause machen und im nächsten Bild weiterzeichnen.
// show: welche Ebenen an sind. ink: Farben aus css/map.css.
export function* drawLines(ctx, { grid, top, height, width, map, show, ink, inFlat }) {
  const seen = (y, room = 40) => y > top - room && y < top + height + room;
  ctx.lineCap = ctx.lineJoin = "round";

  if (show.lines) {
    const thin = new Path2D(), bold = new Path2D(), deep = new Path2D(), shore = new Path2D(), spots = [];
    ctx.save();
    ctx.translate(0, top);
    contours(grid, INTERVAL, (x1, y1, x2, y2, h) => {
      const path = h === 0 ? shore : h < 0 ? deep : h % BOLD ? thin : bold;
      path.moveTo(x1, y1); path.lineTo(x2, y2);
      if (path === bold && h > 0) spots.push([x1, y1, Math.atan2(y2 - y1, x2 - x1), h]);
    });
    ctx.strokeStyle = ink.contour;
    ctx.globalAlpha = 0.55; ctx.lineWidth = 0.7; ctx.stroke(thin);
    ctx.globalAlpha = 0.85; ctx.lineWidth = 1.15; ctx.stroke(bold);
    ctx.strokeStyle = ink.water;
    ctx.globalAlpha = 0.4; ctx.lineWidth = 0.8; ctx.stroke(deep);
    ctx.globalAlpha = 0.9; ctx.lineWidth = 1.6; ctx.stroke(shore);
    ctx.restore();
    yield;
    ctx.save();
    ctx.translate(0, top);
    // Höhenzahlen auf den dicken Linien, mit Abstand zueinander und nie hinter Text oder dem Namen.
    const set = [];
    ctx.font = "500 11px Archivo, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let n = 0; n < spots.length; n += 7) {
      const [x, y, a, h] = spots[(n * 13) % spots.length];
      if (x < 40 || x > width - 40 || y < 24 || y > height - 24 || inFlat(x, y + top, 26) || set.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 230)) continue;
      set.push([x, y]);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.abs(a) > Math.PI / 2 ? a + Math.PI : a);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "destination-out"; ctx.fillRect(-16, -5, 32, 10);
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = ink.contour; ctx.fillText(String(h), 0, 0.5);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  yield;

  if (show.water && map.river) {
    const { path, miles, length } = map.river;
    ctx.strokeStyle = ink.water;
    for (let i = 1; i < path.length; i += 1) {
      if (!seen(path[i][1])) continue;
      ctx.lineWidth = 1.4 + 6.5 * (miles[i] / length);
      ctx.beginPath(); ctx.moveTo(...path[i - 1]); ctx.lineTo(...path[i]); ctx.stroke();
    }
  }

  if (show.forest) {
    const shade = new Path2D(), crown = new Path2D(), light = new Path2D();
    let n = 0;
    for (const t of map.trees(top - 10, top + height + 10)) {
      if ((n += 1) % 150 === 0) yield;
      shade.moveTo(t.x + t.r + 1.4, t.y + 1.8); shade.arc(t.x + 1.4, t.y + 1.8, t.r, 0, 7);
      crown.moveTo(t.x + t.r, t.y); crown.arc(t.x, t.y, t.r, 0, 7);
      light.moveTo(t.x, t.y - t.r * 0.3); light.arc(t.x - t.r * 0.28, t.y - t.r * 0.3, t.r * 0.42, 0, 7);
    }
    ctx.fillStyle = ink.shade; ctx.globalAlpha = 0.3; ctx.fill(shade);
    ctx.fillStyle = ink.tree; ctx.globalAlpha = 1; ctx.fill(crown);
    ctx.fillStyle = ink.leaf; ctx.fill(light);
    yield;
  }

  const along = ({ path }, from = 0) => {
    ctx.beginPath();
    let open = false;
    for (let i = from; i < path.length; i += 1) {
      if (!seen(path[i][1], 120)) { open = false; continue; }
      if (open) ctx.lineTo(...path[i]); else ctx.moveTo(...path[i]);
      open = true;
    }
    ctx.stroke();
  };
  if (map.rail && show.trail) {
    ctx.strokeStyle = ink.rail; ctx.lineCap = "butt";
    ctx.lineWidth = 1.6; along(map.rail);
    ctx.lineWidth = 6.5; ctx.setLineDash([1.3, 7]); along(map.rail);
    ctx.setLineDash([]); ctx.lineCap = "round";
  }
  if (show.houses) for (const { houses, cos, sin } of map.towns) {
    for (const h of houses) {
      if (!seen(h.y)) continue;
      const box = (dx, dy, w, k) => {
        ctx.save(); ctx.translate(h.x + dx, h.y + dy); ctx.transform(cos, sin, -sin, cos, 0, 0);
        ctx.fillRect(-w / 2, -k / 2, w, k); ctx.restore();
      };
      ctx.globalAlpha = 0.28; ctx.fillStyle = ink.shade; box(2, 2.6, h.w, h.h);
      ctx.globalAlpha = 1; ctx.fillStyle = ink.lit && h.lit < 0.36 ? ink.lit : ink.house; box(0, 0, h.w, h.h);
    }
  }
  yield;
  if (show.trail && map.trail) {
    ctx.strokeStyle = ink.halo; ctx.lineWidth = 5.5; ctx.globalAlpha = 0.85; along(map.trail);
    ctx.strokeStyle = ink.trail; ctx.lineWidth = 2.6; ctx.globalAlpha = 1;
    ctx.setLineDash([11, 6]); along(map.trail); ctx.setLineDash([]);
    for (const [x, y] of map.stops) {
      if (!seen(y)) continue;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = ink.halo; ctx.fill(); ctx.lineWidth = 2.6; ctx.stroke();
    }
  }
  // Hinter Text bleibt von allem nur ein Hauch.
  ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = 0.86; ctx.fillStyle = "#000";
  for (const b of map.flats) {
    if (b.bottom < top - 20 || b.top > top + height + 20) continue;
    ctx.beginPath(); ctx.roundRect(b.left - 10, b.top - 6, b.right - b.left + 20, b.bottom - b.top + 12, 14); ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
}
