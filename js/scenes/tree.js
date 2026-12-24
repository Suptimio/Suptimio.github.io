const STEP = 5, REACH = 70, EATEN = 10;

// Ein Baum, der zum Licht wächst (Space Colonization, Runions 2007): Jeder Lichtpunkt zieht am nächsten Ast.
// Erreicht ein Ast den Punkt, ist er verbraucht. Die Blätter sind Vögel, sie landen auf den Zweigen.
export default function tree({ width, height, random }) {
  const nodes = [{ x: width * 0.46, y: height, up: -1, thick: 0 }];
  let light = [], fresh = [0], grown = false;
  const crown = { x: width * 0.5, y: height * 0.37, rx: width * 0.49, ry: height * 0.36 };
  for (let n = Math.round(Math.max(320, Math.min(1500, (crown.rx * crown.ry) / 42))); light.length < n;) {
    const a = random() * 2 * Math.PI, out = Math.sqrt(random());
    // Unten schmaler, sonst wird aus der Krone ein Luftballon.
    const y = crown.y + crown.ry * out * Math.sin(a), low = Math.max(0, (y - crown.y) / crown.ry);
    light.push({ x: crown.x + crown.rx * out * Math.cos(a) * (1 - 0.35 * low), y, near: 0, far: Infinity });
  }
  const look = () => {
    for (const p of light) for (const k of fresh) {
      const d = Math.hypot(nodes[k].x - p.x, nodes[k].y - p.y);
      if (d < p.far) { p.far = d; p.near = k; }
    }
    light = light.filter((p) => p.far > EATEN);
  };
  const thicken = () => {
    for (const n of nodes) { n.load = 0; n.tip = true; }
    for (let i = nodes.length - 1; i > 0; i -= 1) {
      const n = nodes[i];
      n.thick = Math.max(0.8, n.load ** 0.44);
      n.load = n.load || 0.6;
      nodes[n.up].load += n.load;
      nodes[n.up].tip = false;
    }
  };
  look();
  return {
    nodes, still: 900, perches: null,
    step() {
      if (grown) return false;
      const pull = new Map();
      const reached = light.filter((p) => p.far < REACH);
      // Noch kein Licht in Reichweite: Der Stamm wächst dem nächsten entgegen.
      for (const p of reached.length ? reached : light.slice().sort((a, b) => a.far - b.far).slice(0, 12)) {
        const n = nodes[p.near], d = p.far || 1, sum = pull.get(p.near) ?? { x: 0, y: 0 };
        sum.x += (p.x - n.x) / d; sum.y += (p.y - n.y) / d;
        pull.set(p.near, sum);
      }
      fresh = [];
      for (const [k, sum] of pull) {
        const wobble = 0.22 * (random() - 0.5), a = Math.atan2(sum.y, sum.x) + wobble;
        const x = nodes[k].x + STEP * Math.cos(a), y = nodes[k].y + STEP * Math.sin(a);
        // Ziehen zwei Lichter gleich stark in verschiedene Richtungen, käme hier immer wieder derselbe Ast heraus.
        if (nodes[k].last && Math.hypot(nodes[k].last.x - x, nodes[k].last.y - y) < STEP * 0.6) { light = light.filter((p) => p.near !== k); continue; }
        fresh.push(nodes.length);
        nodes.push(nodes[k].last = { x, y, up: k, thick: 0.8 });
      }
      look();
      thicken();
      if (!light.length || nodes.length > 4200 || (this.age = (this.age ?? 0) + 1) > 420) {
        grown = true;
        this.perches = [];
        for (const n of nodes) {
          if (n.thick < 1.5 && !this.perches.some(([x, y]) => Math.abs(x - n.x) < 9 && Math.abs(y - n.y) < 9)) this.perches.push([n.x, n.y]);
        }
      }
      return true;
    },
    draw(ctx) {
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.92;
      const widths = new Map();
      for (let i = 1; i < nodes.length; i += 1) {
        const n = nodes[i], key = Math.round(n.thick * 2) / 2, path = widths.get(key) ?? new Path2D();
        path.moveTo(nodes[n.up].x, nodes[n.up].y);
        path.lineTo(n.x, n.y);
        widths.set(key, path);
      }
      for (const [thick, path] of widths) { ctx.lineWidth = thick; ctx.stroke(path); }
    },
  };
}
