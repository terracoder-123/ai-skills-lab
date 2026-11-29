// The hero's guide: a 3D-cartoon kid brought to life from one picture (assets/guide.webp).
// A WebGL "puppet rig": a dense mesh bends per region (body sway, breathing, a head that turns
// toward the pointer with face parallax, a waving forearm, a happy hop) and the fragment shader
// adds blinks and eyes that follow the pointer. No dependencies; the plain image is the fallback.
import { input, onFrame } from "./fx.js";

const IMG = [467, 1140];
const VIEW = [-60, -90, 527, 1170]; // the canvas, in image pixels: room around him to wave and hop
// Rig points in image pixels: eye centre, radii, upper and lower lid lines, top of the lid skin
const EYES = [[133, 204, 24, 16, 188, 220, 176], [226, 198, 23, 17, 181, 215, 169]];
const TIPS = [
  "Hi! Ready to learn AI the safe way?",
  "Rule 1: never share passwords with a chatbot.",
  "Try the CRAFT formula for better prompts!",
  "AI can sound sure and still be wrong. Check it!",
  "Use AI to help you think, not to think for you.",
  "Tap me for another tip!",
];

const VERT = `
attribute vec2 aPos;
uniform vec4 uView;
uniform vec2 uImg, uLook;
uniform float uT, uWave, uBreath, uHop, uSquash, uSway;
varying vec2 vUv;
vec2 rot(vec2 p, vec2 c, float a) {
  float s = sin(a), k = cos(a);
  p -= c;
  return c + vec2(p.x * k - p.y * s, p.x * s + p.y * k);
}
void main() {
  vec2 p = aPos;
  vUv = aPos / uImg;
  // forearm and hand wave around the elbow (the hair and face are left alone)
  float wHand = smoothstep(352.0, 300.0, aPos.y) * smoothstep(322.0, 352.0, aPos.x);
  p = mix(p, rot(p, vec2(430.0, 335.0), uWave), wHand);
  // the head tilts around the neck and turns toward the pointer; the face moves more than the outline
  float wHead = smoothstep(190.0, 125.0, distance(aPos, vec2(178.0, 190.0))) * (1.0 - wHand);
  p = mix(p, rot(p, vec2(178.0, 335.0), sin(uT * 0.8) * 0.02 + uLook.x * 0.05), wHead);
  float wFace = smoothstep(115.0, 25.0, distance(aPos, vec2(180.0, 215.0)));
  p += vec2(uLook.x * 5.0, -uLook.y * 3.5) * wFace * wHead;
  // breathing lifts everything above the hips a little
  p.y -= max(0.0, 680.0 - aPos.y) * 0.007 * uBreath;
  // whole-body sway, feet planted
  p = mix(p, rot(p, vec2(234.0, 1120.0), uSway), smoothstep(1140.0, 880.0, aPos.y));
  // hop with squash and stretch
  p.y = 1120.0 + (p.y - 1120.0) * (1.0 + uSquash);
  p.x = 234.0 + (p.x - 234.0) * (1.0 - uSquash * 0.5);
  p.y -= uHop;
  vec2 c = (p - uView.xy) / (uView.zw - uView.xy);
  gl_Position = vec4(c.x * 2.0 - 1.0, 1.0 - c.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex;
uniform vec2 uImg, uLook;
uniform float uBlink;
uniform vec4 uE0, uE1; // eye centre x, y and radii
uniform vec3 uL0, uL1; // upper lid, lower lid, top of the lid skin
varying vec2 vUv;
vec2 eye(vec2 px, vec4 e, vec3 l) {
  // the iris follows the pointer inside the eye white
  float r = length((px - e.xy) / e.zw);
  px -= vec2(uLook.x * 4.0, -uLook.y * 2.5) * smoothstep(1.0, 0.4, r);
  // blink: stretch the lid skin down over the eye and squeeze the eye into the lash line
  float q = (px.x - e.x) / (e.z * 1.15);
  float m = l.x + (l.y - l.x) * 0.92 * uBlink * sqrt(max(0.0, 1.0 - q * q));
  if (px.y > l.z && px.y < l.y) {
    px.y = px.y < m
      ? l.z + (px.y - l.z) * (l.x - l.z) / max(m - l.z, 0.001)
      : l.x + (px.y - m) * (l.y - l.x) / max(l.y - m, 0.001);
  }
  return px;
}
void main() {
  vec2 px = eye(eye(vUv * uImg, uE0, uL0), uE1, uL1);
  gl_FragColor = texture2D(uTex, px / uImg);
}`;

function program(gl) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!v || !f) return null;
  const p = gl.createProgram();
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function mountGuide(root) {
  const img = root.querySelector(".guide-img"), say = root.querySelector(".guide-say span");
  const canvas = document.createElement("canvas");
  canvas.className = "guide-gl";
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
  const prog = gl && program(gl);
  if (!prog) return null;
  root.prepend(canvas);
  gl.useProgram(prog);
  const u = (n) => gl.getUniformLocation(prog, n);
  const U = Object.fromEntries(["uView", "uImg", "uLook", "uT", "uWave", "uBreath", "uHop", "uSquash", "uSway", "uTex", "uBlink", "uE0", "uE1", "uL0", "uL1"].map((n) => [n, u(n)]));
  gl.uniform4f(U.uView, ...VIEW);
  gl.uniform2f(U.uImg, ...IMG);
  EYES.forEach(([cx, cy, rx, ry, lid, low, skin], i) => {
    gl.uniform4f(U["uE" + i], cx, cy, rx, ry);
    gl.uniform3f(U["uL" + i], lid, low, skin);
  });

  // a 46 x 112 grid over the picture: fine enough for smooth bends
  const NX = 46, NY = 112;
  const pos = new Float32Array((NX + 1) * (NY + 1) * 2);
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { pos[k++] = (i / NX) * IMG[0]; pos[k++] = (j / NY) * IMG[1]; }
  const idx = new Uint16Array(NX * NY * 6);
  for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, c = a + NX + 1;
    idx.set([a, a + 1, c, a + 1, c + 1, c], k);
    k += 6;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let ready = false;
  const upload = () => {
    // a power-of-two copy so WebGL 1 can mipmap it (crisp when drawn smaller than the source)
    const pot = document.createElement("canvas");
    pot.width = 512;
    pot.height = 1024;
    pot.getContext("2d").drawImage(img, 0, 0, 512, 1024);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uTex, 0);
    ready = true;
  };
  img.complete && img.naturalWidth ? upload() : img.addEventListener("load", upload, { once: true });

  const fit = () => {
    const r = root.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(root);
  fit();
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(root);

  // ----- behaviour -----
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let t = 0, blinkIn = 1.6, blinkT = -1, blink = 0;
  let waveFrom = 0.9, waveTo = 3.1, nextWave = 11, waveEnv = 0;
  let hopT = -1, tip = 0, tipAt = 1.4, typed = 0, text = say.textContent;
  const look = { x: 0, y: 0 };
  const wave = (secs) => { if (t > waveTo - 0.3) { waveFrom = t; waveTo = t + secs; } };
  const nextTip = () => { text = TIPS[tip++ % TIPS.length]; typed = 0; tipAt = t + 7.5; };
  const onEnter = () => wave(1.8);
  const onClick = () => { hopT = 0; wave(1.6); nextTip(); };
  root.addEventListener("pointerenter", onEnter);
  root.addEventListener("click", onClick);

  let shown = false;
  const off = onFrame((dt) => {
    if (!root.isConnected) return destroy();
    if (!ready || !visible || document.hidden) return;
    t += dt;
    // blinks every few seconds, sometimes twice
    if (blinkT < 0 && (blinkIn -= dt) <= 0) blinkT = 0;
    if (blinkT >= 0) {
      blinkT += dt;
      blink = Math.sin(Math.min(1, blinkT / 0.16) * Math.PI);
      if (blinkT >= 0.16) { blinkT = -1; blink = 0; blinkIn = Math.random() < 0.2 ? 0.12 : 2.4 + Math.random() * 3.4; }
    }
    // wave in bursts, and whenever someone says hi
    if (t > nextWave) { wave(2); nextWave = t + 9 + Math.random() * 5; }
    const waving = t > waveFrom && t < waveTo;
    waveEnv += ((waving ? 1 : 0) - waveEnv) * (1 - Math.exp(-dt * (waving ? 7 : 4)));
    // look at the pointer, or let the eyes wander when it is still
    const r = root.getBoundingClientRect();
    const hx = r.left + ((178 - VIEW[0]) / (VIEW[2] - VIEW[0])) * r.width, hy = r.top + ((205 - VIEW[1]) / (VIEW[3] - VIEW[1])) * r.height;
    const idle = !finePointer || performance.now() - input.moved > 2600;
    const tx = idle ? Math.sin(t * 0.45) * 0.55 : clamp((input.x - hx) / 340, -1, 1);
    const ty = idle ? Math.sin(t * 0.31 + 1) * 0.3 : clamp((hy - input.y) / 280, -1, 1);
    look.x += (tx - look.x) * (1 - Math.exp(-dt * 6));
    look.y += (ty - look.y) * (1 - Math.exp(-dt * 6));
    // hop
    let hop = 0, squash = 0;
    if (hopT >= 0) {
      const p = Math.min(1, (hopT += dt) / 0.62);
      hop = Math.sin(p * Math.PI) * 40;
      squash = Math.sin(p * Math.PI * 2) * 0.05;
      if (p >= 1) hopT = -1;
      root.style.setProperty("--hop", (hop / 40).toFixed(3));
    }
    // speech bubble: type out a new tip every few seconds
    if (t > tipAt) nextTip();
    if (typed < text.length) {
      typed = Math.min(text.length, typed + dt * 40);
      say.textContent = text.slice(0, Math.ceil(typed));
    }

    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uWave, waveEnv * Math.sin(t * 8.5) * 0.21 + Math.sin(t * 1.3) * 0.035);
    gl.uniform1f(U.uBreath, Math.sin(t * 2.1));
    gl.uniform1f(U.uSway, Math.sin(t * 0.9) * 0.008 + look.x * 0.01);
    gl.uniform1f(U.uHop, hop);
    gl.uniform1f(U.uSquash, squash);
    gl.uniform1f(U.uBlink, blink);
    gl.uniform2f(U.uLook, look.x, look.y);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    if (!shown) { shown = true; root.classList.add("gl-on"); }
  });

  let gone = false;
  function destroy() {
    if (gone) return;
    gone = true;
    off();
    ro.disconnect();
    io.disconnect();
    root.removeEventListener("pointerenter", onEnter);
    root.removeEventListener("click", onClick);
    root.classList.remove("gl-on");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  }
  return { destroy, wave, hop: onClick };
}
