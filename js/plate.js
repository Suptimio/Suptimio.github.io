// Zeichnet die Platte mit WebGL 2. Die Bewegung der Körner rechnet grains.js.
import { MODES, createGrains, fieldFromMask, fieldFromMode, step } from "./grains.js";

const DT = 1 / 60;
const THICKNESS = 0.07;
const SHADOW_Z = -0.95;

const PROJECT = `#version 300 es
precision highp float;
uniform vec2 uCenter, uHalf, uView;
uniform float uScale, uYaw, uPitch, uFlex;
uniform sampler2D uField;
float bend(vec2 p) {
  vec2 size = vec2(textureSize(uField, 0));
  vec2 t = clamp((p / uHalf + 1.) * .5, 0., 1.) * (size - 1.);
  return texelFetch(uField, ivec2(t + .5), 0).r * uFlex;
}
vec4 project(vec3 p) {
  float c = cos(uYaw), s = sin(uYaw);
  float x = p.x * c - p.y * s, y = p.x * s + p.y * c;
  float depth = y * cos(uPitch) - p.z * sin(uPitch);
  float w = 1. + depth * .2;
  vec2 px = uCenter + uScale * vec2(x, y * sin(uPitch) + p.z * cos(uPitch)) / w;
  return vec4((px / uView * 2. - 1.) * w, depth * .15 * w, w);
}
`;

const PLATE_VS = `${PROJECT}
in vec3 aPos;
in float aSide;
out vec3 vPos;
flat out float vSide;
void main() {
  vec2 p = aPos.xy * uHalf;
  vPos = vec3(p, bend(p) + aPos.z);
  vSide = aSide;
  gl_Position = project(vPos);
}`;
const PLATE_FS = `#version 300 es
precision highp float;
uniform vec3 uPlate, uSheen;
uniform vec2 uHalf;
uniform float uYaw;
in vec3 vPos;
flat in float vSide;
out vec4 color;
void main() {
  if (vSide > .5) { color = vec4(mix(uPlate * .72, uSheen, vSide > 1.5 ? .55 : .2), 1.); return; }
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (n.z < 0.) n = -n;
  vec2 view = vec2(sin(uYaw), cos(uYaw));
  float along = dot(vPos.xy, view) + dot(n.xy, view) * 3.;
  float band = exp(-pow((along - .75) * 1.15, 2.));
  vec2 edge = uHalf - abs(vPos.xy);
  float rim = 1. - smoothstep(.0, .012, min(edge.x, edge.y));
  color = vec4(mix(uPlate, uSheen, band * .6 + rim * .7), 1.);
}`;

const SHADOW_VS = `${PROJECT}
in vec3 aPos;
out vec2 vP;
void main() {
  vP = aPos.xy * (uHalf + .7);
  gl_Position = project(vec3(vP, ${SHADOW_Z}));
}`;
const SHADOW_FS = `#version 300 es
precision highp float;
uniform vec2 uHalf;
uniform float uShadow;
in vec2 vP;
out vec4 color;
void main() {
  vec2 d = smoothstep(uHalf + .6, uHalf - .6, abs(vP));
  color = vec4(0., 0., 0., d.x * d.y * uShadow);
}`;

const SAND_VS = `${PROJECT}
in vec3 aPos;
uniform float uSize;
uniform vec3 uSand, uSand2;
out vec3 vColor;
void main() {
  gl_Position = project(vec3(aPos.xy, aPos.z + bend(aPos.xy)));
  float pick = fract(float(gl_VertexID) * .61803);
  gl_PointSize = uSize * (.75 + pick * .5) / gl_Position.w;
  vColor = mix(uSand, uSand2, step(.72, pick));
}`;
const SAND_FS = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 color;
void main() {
  if (length(gl_PointCoord - .5) > .5) discard;
  color = vec4(vColor, 1.);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(p, shader);
  }
  gl.bindAttribLocation(p, 0, "aPos");
  gl.bindAttribLocation(p, 1, "aSide");
  gl.linkProgram(p);
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

// Oberseite als Gitter, damit sie sich biegen kann, dazu vier Seitenflächen.
function plateMesh(cells = 64) {
  const v = [];
  const at = (i) => (i / cells) * 2 - 1;
  const quad = (a, b, c, d, side) => { for (const q of [a, b, c, a, c, d]) v.push(...q, side); };
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      quad([at(x), at(y), 0], [at(x + 1), at(y), 0], [at(x + 1), at(y + 1), 0], [at(x), at(y + 1), 0], 0);
    }
  }
  for (let i = 0; i < cells; i++) {
    const [a, b] = [at(i), at(i + 1)];
    for (const s of [-1, 1]) {
      quad([a, s, 0], [b, s, 0], [b, s, -THICKNESS], [a, s, -THICKNESS], 1);
      quad([s, a, 0], [s, b, 0], [s, b, -THICKNESS], [s, a, -THICKNESS], 2);
    }
  }
  return new Float32Array(v);
}

function rgb(value) {
  const n = parseInt(value.trim().slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Wirft einen Fehler, wenn WebGL 2 fehlt. Der Aufrufer blendet die Platte dann aus.
export function createPlate(canvas, slot, { half = [1, 1], yaw = 0.62, pitch = 0.86, grains: count = 26000, onFrame } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) throw new Error("WebGL 2 fehlt");
  const plate = program(gl, PLATE_VS, PLATE_FS);
  const shadow = program(gl, SHADOW_VS, SHADOW_FS);
  const sand = program(gl, SAND_VS, SAND_FS);

  const mesh = plateMesh();
  const vao = (buffer, stride, setup) => {
    const a = gl.createVertexArray();
    gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    setup?.();
    return a;
  };
  const meshBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, meshBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  const meshVao = vao(meshBuffer, 16, () => {
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  });
  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
  const quadVao = vao(quadBuffer, 0);
  const grains = createGrains(count, ...half);
  const sandBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sandBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, grains.pos, gl.DYNAMIC_DRAW);
  const sandVao = vao(sandBuffer, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);

  let field;
  let colors;
  let box;
  let time = 0;
  let hold = 0;
  let drive = 0;
  let airborne = 1;
  let visible = false;
  let raf = 0;
  let last = 0;
  let debt = 0;
  let yawNow = yaw;
  let yawGoal = yaw;

  const readColors = () => {
    const css = getComputedStyle(canvas);
    const get = (name) => rgb(css.getPropertyValue(name));
    colors = { plate: get("--plate"), sheen: get("--plate-sheen"), sand: get("--sand"), sand2: get("--sand-2"), shadow: Number(css.getPropertyValue("--plate-shadow")) };
  };

  const measure = () => {
    const c = canvas.getBoundingClientRect();
    const s = slot.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(c.width * dpr);
    canvas.height = Math.round(c.height * dpr);
    const [ax, ay] = half;
    const [cos, sin] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))];
    const wide = (ax * cos + ay * sin) * 2 * 1.1;
    const tall = (ax * sin + ay * cos) * Math.sin(pitch) * 2 * 1.27;
    box = {
      scale: Math.min(s.width / wide, s.height / tall) * dpr,
      cx: (s.left - c.left + s.width / 2) * dpr,
      cy: (c.bottom - s.top - s.height / 2) * dpr,
      dpr,
    };
  };

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = ({ p, u }, flex) => {
      gl.useProgram(p);
      gl.uniform2f(u.uCenter, box.cx, box.cy);
      gl.uniform2f(u.uHalf, ...half);
      gl.uniform2f(u.uView, canvas.width, canvas.height);
      gl.uniform1f(u.uScale, box.scale);
      gl.uniform1f(u.uYaw, yawNow);
      gl.uniform1f(u.uPitch, pitch);
      gl.uniform1f(u.uFlex, flex);
      return u;
    };
    const flex = drive * 0.035 * Math.sin(time * 26);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let u = use(shadow, 0);
    gl.uniform1f(u.uShadow, colors.shadow);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    u = use(plate, flex);
    gl.uniform3f(u.uPlate, ...colors.plate);
    gl.uniform3f(u.uSheen, ...colors.sheen);
    gl.bindVertexArray(meshVao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 4);

    gl.disable(gl.DEPTH_TEST);
    u = use(sand, flex);
    gl.uniform1f(u.uSize, Math.max(1.5 * box.dpr, box.scale * 0.0085));
    gl.uniform3f(u.uSand, ...colors.sand);
    gl.uniform3f(u.uSand2, ...colors.sand2);
    gl.bindVertexArray(sandVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sandBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, grains.pos);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  const advance = () => {
    time += DT;
    hold -= DT;
    drive = hold > 0 ? Math.min(1, drive + DT * 3) : drive * 0.965 - 0.0008;
    if (drive < 0) drive = 0;
    airborne = step(grains, field, drive, DT);
    yawNow += (yawGoal - yawNow) * 0.08;
  };
  const busy = () => drive > 0 || airborne > 0 || Math.abs(yawGoal - yawNow) > 0.0005;

  const frame = (now) => {
    raf = 0;
    debt = Math.min(debt + (now - last) / 1000, DT * 3);
    last = now;
    while (debt >= DT) { advance(); debt -= DT; }
    draw();
    onFrame?.(drive, time);
    wake();
  };
  const wake = () => {
    if (raf || !visible || !busy()) return;
    if (!last || performance.now() - last > 200) last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const setField = (next, seconds) => {
    field = next;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, field.w, field.h, 0, gl.RED, gl.FLOAT, field.u);
    hold = seconds;
    if (reducedMotion()) {
      while (hold > 0 || drive > 0 || airborne > 0) { advance(); if (time > 1e4) break; }
      draw();
    } else {
      airborne = 1;
      wake();
    }
  };

  readColors();
  measure();
  new ResizeObserver(() => { measure(); if (field) draw(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);

  // Ziehen dreht die Platte, ein Klick ohne Ziehen löst "plate-tap" aus.
  let grab = null;
  slot.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    slot.setPointerCapture(event.pointerId);
    grab = { x: event.clientX, yaw: yawGoal, moved: false };
  });
  slot.addEventListener("pointermove", (event) => {
    if (!grab || !event.isPrimary) return;
    const dx = event.clientX - grab.x;
    if (Math.abs(dx) > 5) grab.moved = true;
    if (grab.moved) yawGoal = grab.yaw + dx * 0.006;
    if (reducedMotion()) { yawNow = yawGoal; draw(); } else wake();
  });
  slot.addEventListener("pointerup", () => {
    if (grab && !grab.moved) slot.dispatchEvent(new Event("plate-tap"));
    grab = null;
  });
  slot.addEventListener("pointercancel", () => { grab = null; });

  return {
    setMode: (index, seconds = 4.2) => setField(fieldFromMode(MODES[index]), seconds),
    setText: (text, seconds = 4.5) => setField(textField(text, half), seconds),
    recolor: () => { readColors(); if (field) draw(); },
  };
}

function textField(text, [ax, ay]) {
  const h = 280;
  const w = Math.round((h * ax) / ay);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let size = h * 0.82;
  const font = () => { ctx.font = `800 ${size}px Archivo, sans-serif`; };
  font();
  size *= Math.min(1, (w * 0.88) / ctx.measureText(text).width);
  font();
  ctx.textAlign = "center";
  const box = ctx.measureText(text);
  ctx.fillText(text, w / 2, h / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
  const { data } = ctx.getImageData(0, 0, w, h);
  // Zeile 0 ist oben im Bild, auf der Platte aber der vordere Rand.
  const mask = Array.from({ length: w * h }, (_, i) => data[((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4 + 3] > 110);
  return fieldFromMask(mask, w, h);
}
