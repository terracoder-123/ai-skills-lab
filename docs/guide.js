// Kai, the site's 3D-cartoon guide, brought to life from one picture (assets/guide.webp) by a WebGL
// "puppet rig". A dense mesh bends per region: body sway, breathing, a head that turns toward the
// pointer, nods and tilts, a waving forearm, a jaw that drops when he talks, and happy hops. The
// fragment shader adds blinks, eyes that follow the pointer and a talking mouth (a sprite cut from a
// second render, assets/guide-mouth.webp). The plain picture stays as the fallback.
// Kai wears the look chosen in his wardrobe (looks.js): a recoloured hoodie and accessories painted in
// the picture's own pixels, so they bend with him. With reduced motion he is drawn still.
// Used in the home hero, as the face of Talk to Kai, as the corner buddy (buddy.js) and in the wardrobe.
import { input, onFrame } from "./fx.js";
import { currentLook, paint, tintOf, hasAccessories } from "./looks.js";

const IMG = [467, 1140];
// The canvas area, in image pixels: full body (room to wave and hop) or head and shoulders
export const VIEWS = { full: [-60, -90, 527, 1170], bust: [-40, -70, 507, 720] };
// Rig points in pixels of assets/guide.webp: eye centre, radii, upper and lower lid, top of the lid skin
const EYES = [[133, 204, 24, 16, 188, 220, 176], [226, 198, 23, 17, 181, 215, 169]];
// The mouth sprite's rectangle, and where the upper lip sits in it (fraction of its height)
const MOUTH = [134, 242, 104, 60, 0.283];
export const TIPS = [
  "Hi, I'm Kai! Ready to learn AI the safe way?",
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
uniform float uT, uWave, uBreath, uHop, uSquash, uSway, uNod, uTilt, uJaw;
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
  // the jaw drops a little while he talks
  float wJaw = smoothstep(258.0, 286.0, aPos.y) * smoothstep(345.0, 300.0, aPos.y) * smoothstep(80.0, 30.0, abs(aPos.x - 184.0));
  p.y += uJaw * 4.0 * wJaw;
  // the head tilts around the neck, nods, and turns toward the pointer; the face moves more than the outline
  float wHead = smoothstep(190.0, 125.0, distance(aPos, vec2(178.0, 190.0))) * (1.0 - wHand);
  p = mix(p, rot(p, vec2(178.0, 335.0), sin(uT * 0.8) * 0.02 + uLook.x * 0.05 + uTilt), wHead);
  p.y += uNod * wHead;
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
uniform sampler2D uTex, uMouthTex, uAccTex, uMaskTex;
uniform vec2 uImg, uLook;
uniform float uBlink, uMouth, uMouthTop, uAcc, uTintOn;
uniform vec4 uE0, uE1, uMouthRect; // eyes: centre and radii; mouth sprite rectangle
uniform vec3 uL0, uL1;             // upper lid, lower lid, top of the lid skin
uniform vec3 uTintA, uTintB;       // hoodie colour for the darkest and brightest fabric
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
  vec4 c = texture2D(uTex, px / uImg);
  if (uTintOn > 0.5 && c.a > 0.004) {
    // recolour the hoodie, keeping its folds and shading
    float m = texture2D(uMaskTex, px / uImg).r;
    if (m > 0.004) {
      vec3 rgb = c.rgb / c.a;
      vec3 col = mix(uTintA, uTintB, smoothstep(0.03, 0.5, dot(rgb, vec3(0.299, 0.587, 0.114))));
      c.rgb = mix(rgb, col, m) * c.a;
    }
  }
  if (uMouth > 0.01) {
    // the open-mouth sprite, opened downward from the upper lip by uMouth
    vec2 q = (px - uMouthRect.xy) / uMouthRect.zw;
    if (q.y > uMouthTop) q.y = uMouthTop + (q.y - uMouthTop) / max(uMouth, 0.25);
    if (q.x >= 0.0 && q.x <= 1.0 && q.y >= 0.0 && q.y <= 1.0) {
      vec4 m = texture2D(uMouthTex, q) * smoothstep(0.0, 0.35, uMouth);
      c = m + c * (1.0 - m.a);
    }
  }
  if (uAcc > 0.5) {
    // accessories, sampled before the eye warp so glasses don't blink
    vec4 a = texture2D(uAccTex, vUv);
    c = a + c * (1.0 - a.a);
  }
  gl_FragColor = c;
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

// A power-of-two canvas in the picture's pixel space, so WebGL 1 can mipmap it (crisp when drawn small)
function potCanvas(draw) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.setTransform(512 / IMG[0], 0, 0, 1024 / IMG[1], 0, 0);
  draw(ctx);
  return c;
}

function texture(gl, unit, source, mip, old) {
  if (old) gl.deleteTexture(old);
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Every Kai on the page, so a wardrobe change shows up on all of them at once
const live = new Set();
export function setLook(look) {
  for (const k of live) k(look);
}

// The hoodie mask is shared by every Kai and only downloaded once a colour is chosen
let maskImg = null;
const loadMask = () => (maskImg ||= new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = no;
  i.src = "assets/guide-hoodie.webp";
}));

// root holds .kai-stage (canvas + fallback picture) and an optional .guide-say speech bubble.
// tips: lines to rotate through in the bubble, or false for a quiet guide that speaks when asked.
// still: draw him without any movement (for reduced motion); he still wears his look and talks in text.
export function mountGuide(root, { view = VIEWS.full, tips = TIPS, hello = true, still = false } = {}) {
  const stage = root.querySelector(".kai-stage") || root;
  const img = stage.querySelector(".guide-img");
  const bubble = root.querySelector(".guide-say"), say = bubble?.querySelector("span");
  const canvas = document.createElement("canvas");
  canvas.className = "guide-gl";
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
  const prog = gl && program(gl);
  if (!prog) return null;
  let gone = false, dirty = true; // dirty: a still Kai only redraws when something changed
  stage.prepend(canvas);
  gl.useProgram(prog);
  const U = Object.fromEntries(["uView", "uImg", "uLook", "uT", "uWave", "uBreath", "uHop", "uSquash", "uSway", "uNod", "uTilt", "uJaw", "uTex", "uMouthTex", "uAccTex", "uMaskTex", "uBlink", "uMouth", "uMouthTop", "uAcc", "uTintOn", "uTintA", "uTintB", "uE0", "uE1", "uMouthRect", "uL0", "uL1"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform4f(U.uView, ...view);
  gl.uniform2f(U.uImg, ...IMG);
  EYES.forEach(([cx, cy, rx, ry, lid, low, skin], i) => {
    gl.uniform4f(U["uE" + i], cx, cy, rx, ry);
    gl.uniform3f(U["uL" + i], lid, low, skin);
  });
  gl.uniform4f(U.uMouthRect, MOUTH[0], MOUTH[1], MOUTH[2], MOUTH[3]);
  gl.uniform1f(U.uMouthTop, MOUTH[4]);
  gl.uniform1i(U.uTex, 0);
  gl.uniform1i(U.uMouthTex, 1);
  gl.uniform1i(U.uAccTex, 2);
  gl.uniform1i(U.uMaskTex, 3);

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
  let mouthTex = texture(gl, 1, null, false); // placeholder until the mouth sprite arrives
  const mouthImg = new Image();
  mouthImg.onload = () => { if (!gone) { mouthTex = texture(gl, 1, mouthImg, false, mouthTex); dirty = true; } };
  mouthImg.src = "assets/guide-mouth.webp";
  const upload = () => {
    if (gone) return;
    texture(gl, 0, potCanvas((ctx) => ctx.drawImage(img, 0, 0, IMG[0], IMG[1])), true);
    ready = dirty = true;
  };
  img.complete && img.naturalWidth ? upload() : img.addEventListener("load", upload, { once: true });

  // ----- the look from Kai's wardrobe -----
  let accTex = texture(gl, 2, null, false), maskTex = texture(gl, 3, null, false), lookId = "";
  let maskReady = false;
  const applyLook = (look) => {
    const id = JSON.stringify(look);
    if (gone || id === lookId) return;
    lookId = id;
    const acc = hasAccessories(look);
    if (acc) accTex = texture(gl, 2, potCanvas((ctx) => paint(ctx, look)), true, accTex);
    gl.uniform1f(U.uAcc, acc ? 1 : 0);
    const tint = tintOf(look);
    gl.uniform1f(U.uTintOn, tint && maskReady ? 1 : 0);
    if (tint) {
      gl.uniform3f(U.uTintA, ...tint[0].map((v) => v / 255));
      gl.uniform3f(U.uTintB, ...tint[1].map((v) => v / 255));
      if (!maskReady) loadMask().then((m) => {
        if (gone) return;
        maskTex = texture(gl, 3, potCanvas((ctx) => ctx.drawImage(m, 0, 0, IMG[0], IMG[1])), true, maskTex);
        maskReady = dirty = true;
        if (lookId === id) gl.uniform1f(U.uTintOn, 1);
      }).catch(() => {});
    }
    dirty = true;
  };
  live.add(applyLook);
  applyLook(currentLook());

  const fit = () => {
    const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    dirty = true;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  fit();
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(stage);

  // ----- behaviour -----
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let t = 0, blinkIn = 1.6, blinkT = -1, blink = 0;
  let waveFrom = hello ? 0.9 : -9, waveTo = hello ? 3.1 : -9, nextWave = tips ? 11 : Infinity, waveEnv = 0;
  let hops = [], nodT = -1, tiltT = -1, lookHold = null, lookUntil = 0, lastHop = "";
  let talking = false, talkUntil = 0, mouth = 0, mouthTo = 0, nextSyl = 0;
  let tip = 0, tipAt = tips ? 1.4 : Infinity, quietAt = Infinity, text = say?.textContent || "", typed = still ? text.length : 0;
  const look = { x: 0, y: 0 };

  const wave = (secs = 1.8) => { if (t > waveTo - 0.3) { waveFrom = t; waveTo = t + secs; } };
  const hop = (n = 1) => { for (let i = 0; i < n; i++) hops.push(t + i * 0.62); };
  const show = (msg, secs = 4.5) => {
    if (!say) return;
    text = msg;
    typed = still ? msg.length : 0; // a still Kai shows the whole line at once
    say.textContent = still ? msg : "";
    bubble.classList.remove("quiet");
    talkUntil = Math.max(talkUntil, t + msg.length / 34 + 0.25); // he talks while the words appear
    if (tips) tipAt = t + Math.max(7.5, secs + 3);
    else quietAt = t + secs;
  };
  const onEnter = () => wave(1.8);
  const onClick = () => { hop(1); wave(1.6); if (tips) show(tips[tip++ % tips.length], 7.5); };
  root.addEventListener("pointerenter", onEnter);
  root.addEventListener("click", onClick);

  let shown = false;
  const off = onFrame((dt) => {
    if (!root.isConnected) return destroy();
    if (!ready || !visible || document.hidden) return;
    if (still) {
      if (!dirty) return;
      dt = 0; // no movement at all: the pose, eyes and mouth stay at rest
    }
    dirty = false;
    t += dt;
    // blinks every few seconds, sometimes twice
    if (blinkT < 0 && (blinkIn -= dt) <= 0) blinkT = 0;
    if (blinkT >= 0) {
      blinkT += dt;
      blink = Math.sin(Math.min(1, blinkT / 0.16) * Math.PI);
      if (blinkT >= 0.16) { blinkT = -1; blink = 0; blinkIn = Math.random() < 0.2 ? 0.12 : 2.4 + Math.random() * 3.4; }
    }
    // waves in bursts, and whenever someone says hi
    if (t > nextWave) { wave(2); nextWave = t + 9 + Math.random() * 5; }
    const waving = t > waveFrom && t < waveTo;
    waveEnv += ((waving ? 1 : 0) - waveEnv) * (1 - Math.exp(-dt * (waving ? 7 : 4)));
    // looks at the pointer, at a held spot while thinking, or lets the eyes wander
    const r = stage.getBoundingClientRect();
    const hx = r.left + ((178 - view[0]) / (view[2] - view[0])) * r.width, hy = r.top + ((205 - view[1]) / (view[3] - view[1])) * r.height;
    const idle = !finePointer || performance.now() - input.moved > 2600;
    let tx = idle ? Math.sin(t * 0.45) * 0.55 : clamp((input.x - hx) / 340, -1, 1);
    let ty = idle ? Math.sin(t * 0.31 + 1) * 0.3 : clamp((hy - input.y) / 280, -1, 1);
    if (lookHold && t < lookUntil) [tx, ty] = lookHold;
    look.x += (tx - look.x) * (1 - Math.exp(-dt * 6));
    look.y += (ty - look.y) * (1 - Math.exp(-dt * 6));
    // hops (they can queue up for a double hop)
    let hopY = 0, squash = 0;
    hops = hops.filter((s) => t < s + 0.62);
    for (const s of hops) if (t >= s) {
      const p = (t - s) / 0.62;
      hopY += Math.sin(p * Math.PI) * 40;
      squash += Math.sin(p * Math.PI * 2) * 0.05;
    }
    const hopVar = (hopY / 40).toFixed(2);
    if (hopVar !== lastHop) root.style.setProperty("--hop", (lastHop = hopVar));
    // encouraging nods and a thinking head tilt
    let nod = 0, tilt = 0;
    if (nodT >= 0) { nodT += dt; nod = Math.sin(((nodT % 0.6) / 0.6) * Math.PI) * 7; if (nodT > 1.2) { nodT = -1; nod = 0; } }
    if (tiltT >= 0) {
      tiltT += dt;
      tilt = 0.11 * (tiltT < 0.3 ? tiltT / 0.3 : tiltT < 1.6 ? 1 : Math.max(0, 1 - (tiltT - 1.6) / 0.4));
      if (tiltT > 2) tiltT = -1;
    }
    // talking: the mouth opens and closes like syllables; word() closes it briefly between words
    const speaking = talking || t < talkUntil;
    if (speaking && t > nextSyl) {
      mouthTo = Math.random() < 0.14 ? 0.05 : 0.25 + Math.random() * 0.75;
      nextSyl = t + 0.07 + Math.random() * 0.07;
    }
    if (!speaking) mouthTo = 0;
    mouth += (mouthTo - mouth) * (1 - Math.exp(-dt * 22));
    // the speech bubble types its text; a quiet guide hides it again afterwards
    if (tips && t > tipAt) show(tips[tip++ % tips.length], 7.5);
    if (say && typed < text.length) {
      typed = Math.min(text.length, typed + dt * 34);
      say.textContent = text.slice(0, Math.ceil(typed));
    }
    if (t > quietAt) { bubble?.classList.add("quiet"); quietAt = Infinity; }

    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uWave, waveEnv * Math.sin(t * 8.5) * 0.21 + Math.sin(t * 1.3) * 0.035);
    gl.uniform1f(U.uBreath, Math.sin(t * 2.1));
    gl.uniform1f(U.uSway, Math.sin(t * 0.9) * 0.008 + look.x * 0.01);
    gl.uniform1f(U.uHop, hopY);
    gl.uniform1f(U.uSquash, squash);
    gl.uniform1f(U.uNod, nod);
    gl.uniform1f(U.uTilt, tilt);
    gl.uniform1f(U.uJaw, mouth);
    gl.uniform1f(U.uMouth, mouth);
    gl.uniform1f(U.uBlink, blink);
    gl.uniform2f(U.uLook, look.x, look.y);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    if (!shown) { shown = true; root.classList.add("gl-on"); }
  });

  function destroy() {
    if (gone) return;
    gone = true;
    live.delete(applyLook);
    off();
    ro.disconnect();
    io.disconnect();
    root.removeEventListener("pointerenter", onEnter);
    root.removeEventListener("click", onClick);
    root.classList.remove("gl-on");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  }

  return {
    destroy,
    wave,
    hop: () => hop(1),
    say: show,
    quiet: () => { bubble?.classList.add("quiet"); quietAt = Infinity; },
    talk(on) { talking = on; },
    talkFor(secs) { talkUntil = Math.max(talkUntil, t + secs); },
    word() { mouthTo = 0; nextSyl = t + 0.06; }, // a word boundary from speech synthesis
    react(kind, msg, secs = 4.5) {
      if (kind === "celebrate") { hop(2); wave(2.4); }
      else if (kind === "cheer") hop(1);
      else if (kind === "encourage") { nodT = 0; wave(1.2); }
      else if (kind === "think") { tiltT = 0; lookHold = [0.55, 0.5]; lookUntil = t + 1.9; }
      else if (kind === "wave") wave(2);
      if (msg) show(msg, secs);
    },
  };
}
