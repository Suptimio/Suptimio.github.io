import { jump } from "../lib/rules.js";

const JUMPS = 160_000; // je Bild
const FRAMES = 125;

export default function attractor(stage) {
  let cols, rows, hits, x, y, frame, canvas, pixels, view, from;
  function clear() { hits.fill(0); x = 0.1; y = 0.1; frame = 0; }

  return {
    settle: FRAMES,
    build() {
      const fine = Math.min(stage.ratio, 1200 / stage.width);
      cols = Math.round(stage.width * fine);
      rows = Math.round(stage.height * fine);
      hits = new Uint32Array(cols * rows);
      canvas = document.createElement("canvas");
      canvas.width = cols; canvas.height = rows;
      pixels = canvas.getContext("2d").createImageData(cols, rows);
      view = new Uint32Array(pixels.data.buffer);
      clear();
    },
    change: clear,
    // Ziehen verschiebt a und b
    drag(phase) {
      const { pointer, width, height, values, set } = stage;
      if (phase === "start") from = { x: pointer.x, y: pointer.y, a: values.a, b: values.b };
      set("a", from.a + ((pointer.x - from.x) / width) * 0.8);
      set("b", from.b + ((pointer.y - from.y) / height) * 0.8);
    },
    step() {
      if (frame >= FRAMES) return false;
      frame += 1;
      const { values } = stage;
      const reachX = 1 + Math.abs(values.c), reachY = 1 + Math.abs(values.d);
      const scale = Math.min(cols / (2.08 * reachX), rows / (2.08 * reachY));
      for (let n = 0; n < JUMPS; n += 1) {
        [x, y] = jump(x, y, values);
        hits[Math.floor(rows / 2 + y * scale) * cols + Math.floor(cols / 2 + x * scale)] += 1;
      }
    },
    paint() {
      // Logarithmus, sonst sieht man nur die Stellen, an denen der Punkt ständig vorbeikommt.
      const { ramp, ctx, width, height } = stage;
      const share = (cols * rows) / (frame * JUMPS || 1);
      const top = Math.log(1 + 60);
      for (let i = 0; i < hits.length; i += 1) view[i] = ramp.pixels[hits[i] ? Math.min(255, Math.round((Math.log(1 + hits[i] * share * 2) / top) * 255)) : 0];
      canvas.getContext("2d").putImageData(pixels, 0, 0);
      ctx.drawImage(canvas, 0, 0, width, height);
    },
  };
}
