import { circlesOf, contours, resample } from "../lib/outline.js";
import { draw } from "../lib/rules.js";

const POINTS = 256;
const FASTEST = 60;
const SIZE = 200;
const TURN = 60 * 10; // Bilder für eine Umdrehung

// Rastert den Text und holt sich die Umrisse zurück. So geht jeder Text in jeder Schrift.
function trace(text, stacked) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rows = stacked ? text.split(/\s+/) : [text];
  const font = `800 ${SIZE}px Recursive, sans-serif`;
  ctx.font = font;
  canvas.width = Math.ceil(Math.max(...rows.map((row) => ctx.measureText(row).width))) + 40;
  canvas.height = Math.ceil((rows.length * 0.98 + 0.4) * SIZE);
  ctx.font = font;
  rows.forEach((row, i) => ctx.fillText(row, 20, SIZE * (1 + i * 0.98)));
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return contours(data.filter((_, i) => i % 4 === 3), canvas.width, canvas.height).filter((line) => line.length > 24);
}

export default function fourier(stage) {
  let wheels = [];
  let curves = [];
  let frame = TURN;

  function build() {
    const { width, height, values } = stage;
    const text = values.text.trim() || "Lukas Alischer";
    const lines = trace(text, width < 700);
    const points = lines.flat();
    const [left, right] = [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))];
    const [top, bottom] = [Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[1]))];
    const edge = Math.max(20, width * 0.028);
    const scale = Math.min((width - 2 * edge) / (right - left), (height * 0.62) / (bottom - top));
    const x0 = edge, y0 = (height - (bottom - top) * scale) / 2;
    wheels = lines.map((line) => circlesOf(resample(line, POINTS).map(([x, y]) => [x0 + (x - left) * scale, y0 + (y - top) * scale]), FASTEST));
    bend();
  }
  function bend() {
    curves = wheels.map((wheel) => {
      const circles = wheel.slice(0, stage.values.circles + 1);
      return Array.from({ length: POINTS }, (_, n) => draw(circles, (n / POINTS) * 2 * Math.PI));
    });
  }

  return {
    settle: 1,
    build,
    change: (name) => (name === "text" ? build() : bend()),
    step() { frame += 1; },
    paint() {
      const { ctx, width, height, ink, ramp, values, pointer } = stage;
      ctx.clearRect(0, 0, width, height);
      ctx.lineJoin = "round";
      const head = Math.floor(((frame % TURN) / TURN) * POINTS);
      wheels.forEach((wheel, w) => {
        const curve = curves[w];
        const cx = wheel[0].radius * Math.cos(wheel[0].start), cy = wheel[0].radius * Math.sin(wheel[0].start);
        const close = pointer.inside ? Math.max(0, 1 - Math.hypot(pointer.x - cx, pointer.y - cy) / (width * 0.16)) : 0;
        // Die Räder
        let x = cx, y = cy;
        const time = (head / POINTS) * 2 * Math.PI;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1;
        const arm = [[x, y]];
        ctx.globalAlpha = 0.3 + close * 0.4;
        ctx.beginPath();
        for (const { turns, radius, start } of wheel.slice(1, values.circles + 1)) {
          if (radius > 1.2) { ctx.moveTo(x + radius, y); ctx.arc(x, y, radius, 0, 7); }
          x += radius * Math.cos(turns * time + start);
          y += radius * Math.sin(turns * time + start);
          arm.push([x, y]);
        }
        ctx.stroke();
        ctx.globalAlpha = 0.55 + close * 0.45;
        ctx.beginPath();
        arm.forEach((p) => ctx.lineTo(...p));
        ctx.stroke();
        // Die Linie: ganz als Form, dazu das frisch Gezeichnete als Leuchtspur
        ctx.globalAlpha = 1;
        ctx.lineWidth = Math.max(1.5, width / 620);
        ctx.beginPath();
        curve.forEach((p) => ctx.lineTo(...p));
        ctx.closePath();
        ctx.stroke();
        const TAIL = 14, PIECE = 9;
        ctx.lineWidth *= 1.9;
        ctx.lineCap = "round";
        for (let k = 0; k < TAIL; k += 1) {
          ctx.strokeStyle = ramp.css[Math.round(110 + (k / TAIL) * 120)];
          ctx.beginPath();
          for (let n = 0; n <= PIECE; n += 1) ctx.lineTo(...curve[(head - (TAIL - k) * PIECE + n + POINTS) % POINTS]);
          ctx.stroke();
        }
        ctx.lineCap = "butt";
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(...curve[head], ctx.lineWidth * 0.9, 0, 7);
        ctx.fill();
      });
    },
  };
}
