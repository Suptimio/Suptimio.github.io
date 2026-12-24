// Farbe und Schatten eines Kartenstücks. Je Gitterpunkt ein Pixel, der Browser zieht das Bild weich auf die richtige Größe.
// steps: Höhe in Metern und Farbe, dazwischen wird gemischt.
const THEMES = {
  light: {
    steps: [[-260, 122, 178, 204], [-90, 168, 210, 225], [-1, 205, 231, 236], [0, 246, 238, 217], [130, 238, 240, 221], [700, 238, 243, 232], [1400, 243, 246, 246], [2350, 238, 243, 250], [2620, 255, 255, 255]],
    shadow: [86, 104, 146], bright: [255, 254, 248], dark: 0.72, glow: 0.7,
  },
  dark: {
    steps: [[-260, 3, 13, 26], [-90, 6, 24, 42], [-1, 11, 38, 58], [0, 31, 36, 42], [130, 22, 31, 36], [700, 17, 25, 35], [1400, 18, 26, 42], [2450, 24, 33, 54], [2680, 206, 217, 238]],
    shadow: [3, 6, 14], bright: [150, 178, 226], dark: 0.95, glow: 0.75,
  },
};

export function createRelief({ z, cols, rows, cell }, theme) {
  const { steps, shadow, bright, dark, glow } = THEMES[theme], count = cols * rows;
  const tint = new Float32Array(count * 3), nx = new Float32Array(count), ny = new Float32Array(count), nz = new Float32Array(count);
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const i = r * cols + c, h = z[i];
    // Der Hang aus den Nachbarhöhen, am Rand einseitig. 0.42: Überhöhung.
    const left = c ? i - 1 : i, right = c < cols - 1 ? i + 1 : i, up = r ? i - cols : i, down = r < rows - 1 ? i + cols : i;
    const calm = h < 0 ? 0.25 : 1; // unter Wasser sieht man weniger Relief
    const sx = (-0.42 * calm * (z[right] - z[left])) / ((right - left || 1) * cell), sy = (-0.42 * calm * (z[down] - z[up])) / (((down - up) / cols || 1) * cell);
    const len = Math.hypot(sx, sy, 1);
    nx[i] = sx / len; ny[i] = sy / len; nz[i] = 1 / len;
    let k = 1;
    while (k < steps.length - 1 && steps[k][0] < h) k += 1;
    const [a, b] = [steps[k - 1], steps[k]], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
    for (let n = 0; n < 3; n += 1) tint[i * 3 + n] = a[n + 1] + (b[n + 1] - a[n + 1]) * t;
  }
  const image = new ImageData(cols, rows);
  image.data.fill(255);
  // sun: Stelle der Sonne auf diesem Kartenstück und ihre Höhe darüber. Hell ist, was sich ihr zuneigt.
  return (ctx, sun, shaded) => {
    const { data } = image;
    for (let r = 0, i = 0; r < rows; r += 1) {
      const dy = sun.y - r * cell;
      for (let c = 0; c < cols; c += 1, i += 1) {
        const dx = sun.x - c * cell, far = 1 / Math.sqrt(dx * dx + dy * dy + sun.z * sun.z);
        const light = shaded ? (nx[i] * dx + ny[i] * dy + (nz[i] - 1) * sun.z) * far : 0;
        const [to, amount] = light < 0 ? [shadow, Math.min(0.85, -light * dark)] : [bright, Math.min(0.85, light * glow)];
        const at = i * 4, from = i * 3;
        data[at] = tint[from] + (to[0] - tint[from]) * amount;
        data[at + 1] = tint[from + 1] + (to[1] - tint[from + 1]) * amount;
        data[at + 2] = tint[from + 2] + (to[2] - tint[from + 2]) * amount;
      }
    }
    ctx.putImageData(image, 0, 0);
  };
}
