import { still } from "../lib/motion.js";

// Der Name als nasse Tinte: Der Mauszeiger verwischt ihn, danach läuft er wieder zusammen.
// Schwarze Tinte besteht aus mehreren Farbstoffen, die unterschiedlich weit laufen. Deshalb hat das Verwischte farbige Ränder.
const VERTEX = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

// Feld: Wie weit ist die Tinte an dieser Stelle verschoben? (Anteil der Breite und Höhe)
const FIELD = `#version 300 es
precision highp float;
uniform sampler2D field; uniform vec2 size, from, to, push; uniform float keep, dry, radius, seed;
in vec2 uv; out vec4 color;
float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
void main() {
  vec2 px = 1. / vec2(textureSize(field, 0));
  vec2 d = texture(field, uv).xy;
  vec2 near = (texture(field, uv + vec2(px.x, 0.)).xy + texture(field, uv - vec2(px.x, 0.)).xy
             + texture(field, uv + vec2(0., px.y)).xy + texture(field, uv - vec2(0., px.y)).xy) * .25;
  d = mix(d, near, .12) * keep;
  d *= max(0., 1. - dry / max(length(d * size), .001));
  vec2 a = uv * size - from, b = to - from;
  float along = clamp(dot(a, b) / max(dot(b, b), .001), 0., 1.);
  float distance = length(a - b * along);
  d += push * exp(-distance * distance / (radius * radius));
  if (seed > 0.) {
    float line = uv.y * size.y;
    float streak = noise(line * .09 + seed) * .55 + noise(line * .4 + seed * 2.) * .3 + noise(line * 1.3) * .15;
    d = vec2((streak - .12) * .34, 0.);
  }
  float reach = length(d * size) / (size.x * .3);
  color = vec4(reach > 1. ? d / reach : d, 0., 1.);
}`;

const INK = `#version 300 es
precision highp float;
uniform sampler2D field, name; uniform vec3 paper, ink; uniform vec2 size;
in vec2 uv; out vec4 color;
const int STEPS = 18;
void main() {
  vec2 d = texture(field, uv).xy;
  float moved = length(d * size);
  vec3 cover = vec3(0.);
  if (moved < .05) cover = vec3(texture(name, uv).r);
  else {
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + jitter) / float(STEPS);
      cover += vec3(texture(name, uv - d * t).r, texture(name, uv - d * t * .84).r, texture(name, uv - d * t * .68).r);
    }
    cover /= float(STEPS);
    // Nasse Ränder statt gleichmäßiger Unschärfe
    cover = mix(cover, smoothstep(.12, .62, cover), min(1., moved / 24.));
  }
  color = vec4(mix(paper, ink, cover), 1.);
}`;

const rgb = (color) => color.match(/[\d.]+/g).slice(0, 3).map((n) => n / 255);

export default async function smear(area) {
  if (still.matches) return;
  const heading = area.querySelector("h1");
  const canvas = document.createElement("canvas");
  canvas.ariaHidden = "true";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl?.getExtension("EXT_color_buffer_float") && !gl?.getExtension("EXT_color_buffer_half_float")) return;
  const font = () => {
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(heading);
    return `${fontWeight} ${fontSize} ${fontFamily}`;
  };
  await document.fonts.load(font(), heading.textContent);

  const program = (fragment) => {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    }
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "Shader");
    return { p, at: (name) => gl.getUniformLocation(p, name) };
  };
  const field = program(FIELD);
  const inked = program(INK);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [key, value] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) {
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], gl[value]);
    }
    return t;
  };
  const name = texture();
  let front = { texture: texture(), buffer: gl.createFramebuffer() };
  let back = { texture: texture(), buffer: gl.createFramebuffer() };

  let width = 0;
  let height = 0;
  const pointer = { from: null, to: null };
  let wet = 0;

  // Zeichnet den Namen Buchstabe für Buchstabe genau dorthin, wo ihn der Browser gesetzt hat.
  function measure() {
    const box = canvas.getBoundingClientRect();
    [width, height] = [box.width, box.height];
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const paper = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height });
    const ctx = paper.getContext("2d", { alpha: false });
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.fillStyle = "#fff";
    ctx.textRendering = "geometricPrecision";
    ctx.font = font();
    const metrics = ctx.measureText("L");
    const range = document.createRange();
    const text = heading.firstChild;
    for (let i = 0; i < text.length; i++) {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const at = range.getBoundingClientRect();
      const baseline = at.top + (at.height - metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2 + metrics.fontBoundingBoxAscent;
      ctx.fillText(text.data[i], at.left - box.left, baseline - box.top);
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, name);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, paper);
    for (const side of [front, back]) {
      gl.bindTexture(gl.TEXTURE_2D, side.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, Math.ceil(width / 4), Math.ceil(height / 4), 0, gl.RG, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, side.buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, side.texture, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  function flow(dt, seed = 0) {
    const { from, to } = pointer;
    const push = from ? [(to[0] - from[0]) / width, (to[1] - from[1]) / height] : [0, 0];
    gl.useProgram(field.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, back.buffer);
    gl.viewport(0, 0, Math.ceil(width / 4), Math.ceil(height / 4));
    gl.bindTexture(gl.TEXTURE_2D, front.texture);
    gl.uniform2f(field.at("size"), width, height);
    gl.uniform2f(field.at("from"), ...(from ?? [0, 0]));
    gl.uniform2f(field.at("to"), ...(to ?? [0, 0]));
    gl.uniform2f(field.at("push"), push[0] * 0.9, push[1] * 0.9);
    gl.uniform1f(field.at("keep"), Math.exp(-dt * 1.9));
    gl.uniform1f(field.at("dry"), dt * 9);
    gl.uniform1f(field.at("radius"), Math.max(26, height * 0.2));
    gl.uniform1f(field.at("seed"), seed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    [front, back] = [back, front];
    if (from) pointer.from = pointer.to;
  }

  function draw() {
    const style = getComputedStyle(area);
    gl.useProgram(inked.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, name);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, front.texture);
    gl.uniform1i(inked.at("name"), 1);
    gl.uniform2f(inked.at("size"), width, height);
    gl.uniform3f(inked.at("paper"), ...rgb(style.backgroundColor));
    gl.uniform3f(inked.at("ink"), ...rgb(style.color));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let time = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - time) / 1000);
    time = now;
    flow(dt);
    wet *= Math.exp(-dt * 1.9);
    if (wet < 0.0004) wet = 0;
    draw();
    if (wet) requestAnimationFrame(loop);
  }
  function splash(amount) {
    const dry = wet === 0;
    wet = Math.max(wet, amount);
    if (dry) {
      time = performance.now();
      requestAnimationFrame(loop);
    }
  }

  area.append(canvas);
  area.classList.add("inked");
  measure();
  flow(0, 1 + Math.random() * 50);
  splash(0.3);

  addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    const at = [event.clientX - box.left, box.bottom - event.clientY];
    if (at[1] < -60 || at[1] > height + 60) {
      pointer.from = null;
      return;
    }
    pointer.from ??= at;
    pointer.to = at;
    splash(0.25);
  }, { passive: true });
  new ResizeObserver(() => { measure(); draw(); }).observe(area);
  addEventListener("themechange", draw);
}
