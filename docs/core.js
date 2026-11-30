// Home-page hero: a WebGL "AI core". Thousands of glowing particles wrap an energy orb and a
// wireframe lattice inside 3D orbit rings, with bloom. As you scroll, the particles fly into a
// new shape for each home section (data-core="..." on the section): sphere, galaxy, shield,
// sparkle, helix and knot. Click the core for a pulse. Loaded on demand by app.js; destroy()
// frees the GPU when you leave the page.
import * as THREE from "./vendor/three/three.module.min.js";
import { EffectComposer } from "./vendor/three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/three/addons/postprocessing/UnrealBloomPass.js";
import { NEBULA_VERT, NEBULA_FRAG } from "./nebula.js";
import { clock, input, sky, bus, onFrame, whenBooted } from "./fx.js";
import { isDark, skyColours } from "./theme.js";

THREE.ColorManagement.enabled = false; // every colour below is written exactly as it should look

const TAU = Math.PI * 2;
const GOLD = Math.PI * (3 - Math.sqrt(5));
const R = 2.2; // base radius of every shape, in world units
const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ---------- shapes: n points as a flat [x, y, z, ...] array ----------
function build(n, seed, f) {
  const a = new Float32Array(n * 3), r = seeded(seed);
  for (let i = 0; i < n; i++) {
    const p = f(i, r, n);
    a[i * 3] = p[0];
    a[i * 3 + 1] = p[1];
    a[i * 3 + 2] = p[2];
  }
  return a;
}
const ball = (r, rad) => {
  const u = r() * 2 - 1, th = r() * TAU, s = Math.sqrt(1 - u * u), d = rad * Math.cbrt(r());
  return [Math.cos(th) * s * d, u * d, Math.sin(th) * s * d];
};
const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

// A closed 2D outline: sample points evenly along it, or test if a point is inside
function outline(pts) {
  const segs = [];
  let total = 0;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push([a, b, total, len]);
    total += len;
  });
  return {
    at(t) {
      const d = t * total;
      const [a, b, start, len] = segs.find((s) => d <= s[2] + s[3]) || segs[segs.length - 1];
      const k = (d - start) / (len || 1);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    },
    inside(x, y) {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    },
  };
}
const bez = (p0, p1, p2, p3, steps) => Array.from({ length: steps }, (_, i) => {
  const t = (i + 1) / steps, u = 1 - t;
  return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
});

// The site's own shield icon (with its tick) and the logo's four-point sparkle, normalised to -1..1
const SHIELD = outline([[0, 1], [1, 0.667], [1, 0], ...bez([1, 0], [1, -0.556], [0.5625, -0.889], [0, -1], 14), ...bez([0, -1], [-0.5625, -0.889], [-1, -0.556], [-1, 0], 14), [-1, 0.667]]);
const TICK = [[-0.375, 0.02], [-0.11, -0.25], [0.4, 0.26]];
const STAR = outline([[0, 1], [0.267, 0.267], [1, 0], [0.267, -0.267], [0, -1], [-0.267, -0.267], [-1, 0], [-0.267, 0.267]]);
const arc = (cx, cy, rad, a0, a1, steps = 8) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / steps;
  return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
});
// rounded speech bubble with a tail at the bottom left
const BUBBLE = outline([
  ...arc(-0.68, 0.38, 0.32, Math.PI, Math.PI / 2), ...arc(0.68, 0.38, 0.32, Math.PI / 2, 0),
  ...arc(0.68, -0.28, 0.32, 0, -Math.PI / 2), [-0.2, -0.6], [-0.62, -1.0], [-0.5, -0.6],
  ...arc(-0.68, -0.28, 0.32, -Math.PI / 2, -Math.PI),
]);
const insideOf = (shape, r) => { let x, y; do { x = r() * 2 - 1; y = r() * 2 - 1; } while (!shape.inside(x, y)); return [x, y]; };

const SHAPES = {
  scatter: (n) => build(n, 11, (i, r) => {
    const [x, y, z] = ball(r, 1), l = Math.hypot(x, y, z) || 1, d = 6 + r() * 7;
    return [(x / l) * d, (y / l) * d, (z / l) * d];
  }),
  sphere: (n) => build(n, 12, (i, r) => {
    if (r() < 0.16) return ball(r, R * 0.55);
    const y = 1 - ((i + 0.5) / n) * 2, s = Math.sqrt(1 - y * y), th = GOLD * i, d = R * (1 + (r() - 0.5) * 0.05);
    return [Math.cos(th) * s * d, y * d, Math.sin(th) * s * d];
  }),
  // "Who it's for": a three-armed galaxy of people
  galaxy: (n) => build(n, 13, (i, r) => {
    if (r() < 0.14) { const [x, y, z] = ball(r, 0.6); return rotX([x, y * 0.6, z], 0.5); }
    const d = Math.pow(r(), 0.75) * 3 + 0.25, a = (i % 3) * (TAU / 3) + d * 1.35 + (r() - 0.5) * (0.5 / (d * 0.6 + 0.4));
    return rotX([Math.cos(a) * d, (r() - 0.5) * 0.22 * (1.25 - d / 3.4), Math.sin(a) * d], 0.5);
  }),
  // "Golden rules": the safety shield with its tick
  shield: (n) => build(n, 14, (i, r) => {
    const S = 2.25, k = r();
    if (k < 0.4) { const [x, y] = SHIELD.at(r()); return [x * S, y * S, [-0.3, 0, 0.3][(r() * 3) | 0]]; }
    if (k < 0.7) { const [x, y] = insideOf(SHIELD, r); return [x * S, y * S, (r() - 0.5) * 0.45]; }
    const t = r(), [a, b, u] = t < 0.34 ? [TICK[0], TICK[1], t / 0.34] : [TICK[1], TICK[2], (t - 0.34) / 0.66];
    return [(lerp(a[0], b[0], u) + (r() - 0.5) * 0.08) * S, (lerp(a[1], b[1], u) + (r() - 0.5) * 0.08) * S, (r() - 0.5) * 0.3];
  }),
  // "What you'll learn": the AI Skills Lab sparkle, cut like a gem
  sparkle: (n) => build(n, 15, (i, r) => {
    const k = r();
    if (k < 0.12) { const [x, y] = STAR.at(r()); return [(0.98 + x * 0.3) * 2.3, (0.98 + y * 0.3) * 2.3, (r() - 0.5) * 0.1]; }
    const S = 2.45;
    if (k < 0.45) { const [x, y] = STAR.at(r()); return [x * S, y * S, (r() - 0.5) * 0.06]; }
    const [x, y] = insideOf(STAR, r), c = Math.max(0, 1 - Math.hypot(x, y) * 1.3);
    return [x * S, y * S, (r() < 0.5 ? -1 : 1) * c * 0.8 * r()];
  }),
  // "Beginner to Pro": a rising double helix
  helix: (n) => build(n, 16, (i, r) => {
    const H = 4.8, turns = 2.4, rad = 1.25;
    if (r() < 0.28) {
      const t = (Math.floor(r() * 26) + 0.5) / 26, a = t * turns * TAU, u = r() * 2 - 1;
      return rotZ([Math.cos(a) * rad * u, (t - 0.5) * H, Math.sin(a) * rad * u], 0.32);
    }
    const t = r(), a = t * turns * TAU + (i % 2) * Math.PI, j = () => (r() - 0.5) * 0.08;
    return rotZ([Math.cos(a) * rad + j(), (t - 0.5) * H + j(), Math.sin(a) * rad + j()], 0.32);
  }),
  // "What to ask": a speech bubble with three typing dots
  bubble: (n) => build(n, 18, (i, r) => {
    const S = 2.3, k = r();
    if (k < 0.45) { const [x, y] = BUBBLE.at(r()); return [x * S, y * S, [-0.25, 0, 0.25][(r() * 3) | 0]]; }
    if (k < 0.7) { const [x, y] = insideOf(BUBBLE, r); return [x * S, y * S, (r() - 0.5) * 0.35]; }
    const c = [-0.45, 0, 0.45][(r() * 3) | 0], a = r() * TAU, d = 0.13 * Math.sqrt(r());
    return [(c + Math.cos(a) * d) * S, (0.06 + Math.sin(a) * d) * S, (r() - 0.5) * 0.2];
  }),
  // "Practice": a playful trefoil knot
  knot: (n) => build(n, 17, (i, r) => {
    const t = r() * TAU, rr = Math.cos(3 * t) + 2.1, [ox, oy, oz] = ball(r, 0.32), s = 0.78;
    return [(rr * Math.cos(2 * t) + ox) * s, (rr * Math.sin(2 * t) + oy) * s, (-Math.sin(3 * t) + oz) * s];
  }),
};
const FLAT = new Set(["shield", "sparkle", "bubble"]); // flat shapes sway instead of spinning edge-on

// ---------- shaders ----------
const P_VERT = `
uniform float uTime, uMix, uSwirl, uBurst, uAlpha, uPixel, uSize, uAspect, uRepel;
uniform vec2 uMouse;
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec4 aRand;
varying vec3 vColor;
varying float vAlpha;
float ease(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }
void main() {
  float m = ease(clamp(uMix, 0.0, 1.0));
  vec3 p = mix(aFrom, aTo, m);
  // fly along an arc while morphing, not in a straight line
  p += normalize(aRand.xyz - 0.5 + 0.0001) * sin(m * 3.14159265) * (0.9 + aRand.w * 1.4) * uSwirl;
  float t = uTime * 0.7 + aRand.w * 40.0;
  p += 0.05 * vec3(sin(t + p.y * 1.7), cos(t * 0.9 + p.x * 1.3), sin(t * 1.1 + p.z * 1.5));
  p += normalize(p + 0.0001) * uBurst * (0.6 + aRand.x * 1.8);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  // particles slide away from the mouse pointer
  vec2 ndc = clip.xy / clip.w;
  vec2 d = (ndc - uMouse) * vec2(uAspect, 1.0);
  float dist = length(d);
  ndc += (d / max(dist, 0.0001)) / vec2(uAspect, 1.0) * uRepel * smoothstep(0.3, 0.0, dist) * 0.09;
  clip.xy = ndc * clip.w;
  gl_Position = clip;
  float tw = 0.6 + 0.4 * sin(uTime * (1.2 + aRand.z * 3.0) + aRand.x * 30.0);
  gl_PointSize = uSize * (0.5 + aRand.z) * (0.8 + 0.4 * tw) * uPixel * (11.0 / -mv.z) * (1.0 + uBurst * 0.5);
  vec3 violet = vec3(0.62, 0.46, 1.0), cyan = vec3(0.32, 0.86, 1.0), pink = vec3(1.0, 0.62, 0.98);
  vColor = mix(mix(violet, cyan, smoothstep(0.3, 0.8, aRand.y)), pink, step(0.94, aRand.y));
  float depth = clamp((-mv.z - 8.0) / 6.0, 0.0, 1.0);
  vAlpha = uAlpha * mix(1.0, 0.4, depth) * (0.55 + 0.45 * tw);
}`;

const P_FRAG = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float core = smoothstep(0.2, 0.0, d);
  float halo = exp(-d * d * 16.0) * 0.6;
  gl_FragColor = vec4(vColor * (0.75 + core * 0.9), (core + halo) * vAlpha);
}`;

const ORB_VERT = `
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vP = position;
  gl_Position = projectionMatrix * mv;
}`;

const ORB_FRAG = `
uniform float uTime, uAlpha;
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float band = 0.5 + 0.5 * sin(vP.y * 9.0 - uTime * 2.4);
  float grid = smoothstep(0.93, 1.0, abs(sin(vP.x * 7.0 + uTime * 0.4))) + smoothstep(0.95, 1.0, abs(sin(vP.y * 7.0)));
  vec3 col = mix(vec3(0.38, 0.22, 0.95), vec3(0.2, 0.9, 1.0), f);
  gl_FragColor = vec4(col, (f * 0.95 + 0.05 + band * 0.1 * f + grid * 0.1) * uAlpha);
}`;

// ---------- small textures ----------
function radial(size, stops) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d"), grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
function uniqueVertices(g) {
  const p = g.attributes.position, seen = new Set(), out = [];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map((x) => x.toFixed(3)).join();
    if (!seen.has(k)) { seen.add(k); out.push(...v); }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
}

// ---------- the scene ----------
export function mountCore({ hero, sections = [] }) {
  const mobile = innerWidth < 760 || matchMedia("(pointer: coarse)").matches;
  const N = mobile ? 2600 : 6500;
  const canvas = document.createElement("canvas");
  canvas.className = "core-gl";
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  } catch {
    return null; // no WebGL2: the CSS orb stays
  }
  document.body.prepend(canvas);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  let pr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(pr);

  // the same nebula fx.js draws, so arriving and leaving are seamless
  const skyScene = new THREE.Scene(), skyCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const skyU = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uScroll: { value: 0 }, uDark: { value: 1 }, uPortal: { value: new THREE.Vector4() }, uNight: { value: new THREE.Vector3() }, uNightCloud: { value: new THREE.Vector3() } };
  const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ vertexShader: NEBULA_VERT, fragmentShader: NEBULA_FRAG, uniforms: skyU, depthTest: false, depthWrite: false }));
  skyQuad.frustumCulled = false;
  skyScene.add(skyQuad);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 11;
  const world = new THREE.Group(), tiltG = new THREE.Group(), spin = new THREE.Group();
  scene.add(world);
  world.add(tiltG);
  tiltG.add(spin);
  const additive = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };

  // particles: each one morphs from aFrom to aTo
  const cache = {};
  const shape = (name) => (cache[name] ||= SHAPES[name](N));
  const geo = new THREE.BufferGeometry();
  const aFrom = new THREE.BufferAttribute(shape("scatter").slice(), 3);
  const aTo = new THREE.BufferAttribute(shape("sphere").slice(), 3);
  const rnd = new Float32Array(N * 4);
  const rr = seeded(7);
  for (let i = 0; i < rnd.length; i++) rnd[i] = rr();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute("aFrom", aFrom);
  geo.setAttribute("aTo", aTo);
  geo.setAttribute("aRand", new THREE.BufferAttribute(rnd, 4));
  const U = {
    uTime: { value: 0 }, uMix: { value: 0 }, uSwirl: { value: 1.5 }, uBurst: { value: 0 }, uAlpha: { value: 0 },
    uPixel: { value: pr }, uSize: { value: mobile ? 3.6 : 3.1 }, uMouse: { value: new THREE.Vector2(9, 9) }, uAspect: { value: 1 }, uRepel: { value: 0 },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: P_VERT, fragmentShader: P_FRAG, ...additive }));
  points.frustumCulled = false;
  spin.add(points);

  // wireframe lattice with glowing nodes, an energy orb and a hot core
  const dot = radial(64, [[0, "rgba(255,255,255,1)"], [0.25, "rgba(170,150,255,0.55)"], [1, "rgba(0,0,0,0)"]]);
  const ico = new THREE.IcosahedronGeometry(R * 0.62, 1);
  const latMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.58, 0.45, 1.0), opacity: 0, ...additive });
  const lattice = new THREE.LineSegments(new THREE.EdgesGeometry(ico), latMat);
  const nodeMat = new THREE.PointsMaterial({ size: 0.2, map: dot, color: new THREE.Color(0.45, 0.92, 1.0), opacity: 0, ...additive });
  lattice.add(new THREE.Points(uniqueVertices(ico), nodeMat));
  ico.dispose();
  spin.add(lattice);
  const orbMat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uAlpha: { value: 0 } }, vertexShader: ORB_VERT, fragmentShader: ORB_FRAG, ...additive });
  spin.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.4, 48, 32), orbMat));
  const glowMat = new THREE.SpriteMaterial({ map: radial(128, [[0, "rgba(255,255,255,1)"], [0.22, "rgba(150,130,255,0.5)"], [0.55, "rgba(60,120,255,0.12)"], [1, "rgba(0,0,0,0)"]]), color: new THREE.Color(0.7, 0.8, 1.0), opacity: 0, ...additive });
  const glow = new THREE.Sprite(glowMat);
  tiltG.add(glow);
  const waveMat = new THREE.SpriteMaterial({ map: radial(256, [[0, "rgba(0,0,0,0)"], [0.8, "rgba(0,0,0,0)"], [0.9, "rgba(140,230,255,0.9)"], [1, "rgba(0,0,0,0)"]]), color: new THREE.Color(0.4, 0.85, 1.0), opacity: 0, ...additive });
  const wave = new THREE.Sprite(waveMat);
  world.add(wave);

  // three tilted orbit rings, each with satellites
  const rings = [
    [R * 1.3, [1.2, 0.15, 0], 0.35, [0.3, 0.85, 1.0], 0.6],
    [R * 1.52, [-1.05, 0.5, 0.35], -0.22, [0.62, 0.48, 1.0], 0.5],
    [R * 1.78, [0.42, -0.85, 0.6], 0.14, [0.95, 0.55, 1.0], 0.32],
  ].map(([rad, rot, speed, col, op]) => {
    const pivot = new THREE.Group(), inner = new THREE.Group();
    pivot.rotation.set(...rot);
    pivot.add(inner);
    const pts = Array.from({ length: 181 }, (_, k) => new THREE.Vector3(Math.cos((k / 180) * TAU) * rad, Math.sin((k / 180) * TAU) * rad, 0));
    const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(...col), opacity: 0, ...additive });
    inner.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    const satMat = new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(...col), opacity: 0, ...additive });
    [[0, 0.36], [2.4, 0.22]].forEach(([a, s]) => {
      const sat = new THREE.Sprite(satMat);
      sat.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0);
      sat.scale.setScalar(s);
      inner.add(sat);
    });
    tiltG.add(pivot);
    return { inner, speed, mats: [[mat, op], [satMat, 1]] };
  });

  // a segmented HUD arc that always faces the camera
  const arcPts = [];
  for (let k = 0, ar = R * 1.14; k < 40; k++) {
    if (k % 5 === 4) continue;
    const a0 = (k / 40) * TAU, a1 = a0 + (TAU / 40) * 0.72;
    for (let j = 0; j < 4; j++) {
      const u0 = lerp(a0, a1, j / 4), u1 = lerp(a0, a1, (j + 1) / 4);
      arcPts.push(Math.cos(u0) * ar, Math.sin(u0) * ar, 0, Math.cos(u1) * ar, Math.sin(u1) * ar, 0);
    }
  }
  const arcMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.3, 0.85, 1.0), opacity: 0, ...additive });
  const arcs = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arcPts, 3)), arcMat);
  world.add(arcs);

  // bloom on desktop; phones and slow GPUs render without it
  let composer = null, bloom = null;
  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(pr);
    composer.addPass(new RenderPass(skyScene, skyCam));
    const fg = new RenderPass(scene, camera);
    fg.clear = false;
    composer.addPass(fg);
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.85, 0.55, 0.45);
    composer.addPass(bloom);
  }

  // Themes. Glowing light can't show on white (light added to white is still white). So in the light
  // theme the core gets a dark round window while it sits on its stage (behind Kai in the hero, and
  // the story stage), where it glows exactly as designed; when it drifts beside other sections it's
  // drawn in the same colours without the glow. The dark theme shows it as designed everywhere.
  const glowMats = new Set();
  scene.traverse((o) => { if (o.material?.blending === THREE.AdditiveBlending) glowMats.add(o.material); });
  let glowOn = null;
  const setGlow = (on) => {
    if (on === glowOn) return;
    glowOn = on;
    glowMats.forEach((m) => { m.blending = on ? THREE.AdditiveBlending : THREE.NormalBlending; m.needsUpdate = true; });
    if (bloom) bloom.enabled = on;
  };
  const look = () => {
    const sc = skyColours();
    skyU.uDark.value = isDark() ? 1 : 0;
    skyU.uNight.value.set(...sc.night);
    skyU.uNightCloud.value.set(...sc.cloud);
  };
  look();
  addEventListener("asl:theme", look);

  let w = 0, h = 0;
  const resize = () => {
    const nw = canvas.clientWidth || innerWidth, nh = canvas.clientHeight || innerHeight;
    if (nw === w && Math.abs(nh - h) < (mobile ? 160 : 1)) return; // ignore mobile URL-bar jitter
    w = nw;
    h = nh;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    U.uAspect.value = camera.aspect;
    skyU.uRes.value.set(w * pr, h * pr);
  };
  resize();
  addEventListener("resize", resize);

  // ----- morphing between shapes -----
  let cur = "sphere", queued = null, started = false, morphT = 0, morphDur = 2.6;
  function morphTo(name) {
    if (!SHAPES[name]) return;
    if (!started || morphT < 1 && cur === "sphere" && U.uSwirl.value > 1) return void (queued = name); // let the first assembly finish
    if (name === cur) return;
    // freeze the current in-between positions (arc included) as the new start
    const m = easeIO(Math.min(1, U.uMix.value)), arc = Math.sin(m * Math.PI) * U.uSwirl.value;
    const f = aFrom.array, t = aTo.array;
    for (let i = 0; i < N; i++) {
      const rx = rnd[i * 4] - 0.5, ry = rnd[i * 4 + 1] - 0.5, rz = rnd[i * 4 + 2] - 0.5;
      const amp = (arc * (0.9 + rnd[i * 4 + 3] * 1.4)) / (Math.hypot(rx, ry, rz) || 1), j = i * 3;
      f[j] += (t[j] - f[j]) * m + rx * amp;
      f[j + 1] += (t[j + 1] - f[j + 1]) * m + ry * amp;
      f[j + 2] += (t[j + 2] - f[j + 2]) * m + rz * amp;
    }
    t.set(shape(name));
    aFrom.needsUpdate = aTo.needsUpdate = true;
    U.uMix.value = morphT = 0;
    morphDur = 1.9;
    U.uSwirl.value = 0.85;
    cur = name;
  }
  whenBooted(() => { started = true; });

  let side = "right";
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { side = e.target.dataset.side || "right"; morphTo(e.target.dataset.core); }
  }, { rootMargin: "-45% 0px -45% 0px" });
  sections.forEach((s) => io.observe(s));

  // the pinned story section sends a new shape for each step it shows
  const onShape = (e) => morphTo(e.detail);
  bus?.addEventListener("shape", onShape);

  // stages the core locks onto: the hero HUD, plus any [data-core-anchor] (the story stage)
  const anchors = [hero, ...document.querySelectorAll("[data-core-anchor]")];
  let anchor = hero, lock = 1, glowE = 0;
  let burst = 0, waveT = 0, repel = 0, spinV = 0.16, intro = 0, frames = 0, acc = 0, level = composer ? 2 : 1;
  const amb = { x: 0, y: 0, s: 1 };
  const pulse = (e) => {
    burst = Math.min(1.8, burst + 1.1);
    waveT = 0;
    const el = e?.currentTarget || hero;
    el.classList.remove("pulse");
    void el.offsetWidth;
    el.classList.add("pulse");
  };
  anchors.forEach((a) => a.addEventListener("click", pulse));

  // drop bloom, then resolution and particle count, if the device struggles
  const adapt = (dt) => {
    if (level === 0 || ++frames <= 60 || frames > 900) return;
    acc += dt;
    if (frames % 60) return;
    const avg = acc / 60;
    acc = 0;
    if (avg < 1 / 45) return;
    if (level === 2) {
      composer.dispose();
      bloom.dispose();
      composer = bloom = null;
      level = 1;
    } else {
      pr = 1;
      renderer.setPixelRatio(pr);
      U.uPixel.value = pr;
      geo.setDrawRange(0, Math.floor(N * 0.6));
      w = 0;
      resize();
      level = 0;
    }
  };

  let shown = false;
  const skyTimer = setTimeout(() => (sky.paused = true), 1200);
  const off = onFrame((dt) => {
    const t = clock.t;
    if (started && morphT < 1) {
      morphT = Math.min(1, morphT + dt / morphDur);
      U.uMix.value = morphT;
      if (morphT === 1 && queued) { const q = queued; queued = null; morphTo(q); }
    }

    // where the core sits: locked onto a stage (hero ring or story stage), or drifting at the side
    let active = null;
    for (const a of anchors) {
      const ar = a.getBoundingClientRect();
      if (ar.width && (a === hero ? ar.bottom > h * 0.4 : ar.top < h * 0.75 && ar.bottom > h * 0.25)) { active = a; break; }
    }
    if (active) anchor = active;
    const r = anchor.getBoundingClientRect();
    const visH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360), visW = visH * camera.aspect;
    const hx = ((r.left + r.width / 2) / w - 0.5) * visW, hy = -((r.top + r.height / 2) / h - 0.5) * visH;
    const hs = (((Math.min(r.width, r.height) * Number(anchor.dataset.coreScale || 0.27)) / h) * visH) / R;
    const ka = 1 - Math.exp(-dt * 2.4);
    amb.x += ((mobile ? 0 : (side === "left" ? -1 : 1) * visW * 0.33) - amb.x) * ka;
    amb.y += ((mobile ? -visH * 0.04 : 0) - amb.y) * ka;
    amb.s += ((mobile ? 0.85 : 1.12) - amb.s) * ka;
    lock += ((active ? 1 : 0) - lock) * (1 - Math.exp(-dt * 3.5));
    const L = easeIO(lock);
    world.position.set(lerp(amb.x, hx, L), lerp(amb.y, hy, L), 0);
    world.scale.setScalar(lerp(amb.s, hs, L));
    const dark = skyU.uDark.value > 0.5, win = dark ? 0 : L;
    skyU.uPortal.value.set((world.position.x / visW + 0.5) * w * pr, (world.position.y / visH + 0.5) * h * pr, ((world.scale.x * R * 2.1) / visH) * h * pr, win);
    setGlow(dark || win > 0.5);
    intro = Math.min(1, intro + dt / 1.4);
    const alpha = lerp(mobile ? 0.38 : 0.62, 1, L) * intro;
    // the orb, lattice and rings belong to the sphere; they fade out for every other shape
    glowE += ((cur === "sphere" ? lerp(0.5, 1, L) : 0) - glowE) * (1 - Math.exp(-dt * 3));
    const extras = glowE * alpha;

    // spin faster while scrolling; tilt toward the pointer
    spinV += (0.16 + Math.min(Math.abs(input.vy) * 0.012, 1.6) - spinV) * (1 - Math.exp(-dt * 3));
    if (FLAT.has(cur)) {
      const base = Math.round(spin.rotation.y / TAU) * TAU;
      spin.rotation.y += (base + Math.sin(t * 0.7) * 0.42 - spin.rotation.y) * (1 - Math.exp(-dt * 2.2));
    } else spin.rotation.y += spinV * dt;
    lattice.rotation.x += dt * 0.12;
    lattice.rotation.z -= dt * 0.07;
    const kt = 1 - Math.exp(-dt * 3);
    tiltG.rotation.x += (-input.my * 0.32 + Math.sin(t * 0.3) * 0.06 - tiltG.rotation.x) * kt;
    tiltG.rotation.y += (input.mx * 0.45 - tiltG.rotation.y) * kt;
    rings.forEach((g) => (g.inner.rotation.z += g.speed * dt * (1 + spinV * 2)));
    arcs.rotation.z -= dt * 0.1;

    // pulses, pointer push and opacity
    burst *= Math.exp(-dt * 2.4);
    U.uBurst.value = burst + Math.min(Math.abs(input.vy) * 0.004, 0.25);
    if ((waveT += dt) > 3.6) waveT = 0;
    const wp = Math.min(1, waveT / 1.8);
    wave.scale.setScalar(R * (0.8 + wp * 2.6));
    waveMat.opacity = (1 - wp) * 0.55 * extras;
    repel += ((!mobile && performance.now() - input.moved < 1200 ? 1 : 0) - repel) * (1 - Math.exp(-dt * 4));
    U.uRepel.value = repel;
    U.uMouse.value.set(input.px, input.py);
    U.uTime.value = t;
    U.uAlpha.value = alpha;
    latMat.opacity = 0.5 * extras;
    nodeMat.opacity = 0.95 * extras;
    orbMat.uniforms.uAlpha.value = extras;
    glowMat.opacity = 0.8 * extras * (1 + burst * 0.4);
    glow.scale.setScalar(R * 1.15 * (1 + 0.05 * Math.sin(t * 2.3)) * (1 + burst * 0.5));
    rings.forEach((g) => g.mats.forEach(([m, o]) => (m.opacity = o * extras)));
    arcMat.opacity = 0.45 * extras;
    skyU.uTime.value = t;
    skyU.uMouse.value.set(input.mx, input.my);
    skyU.uScroll.value = input.scroll;
    if (bloom) bloom.strength = 0.85 + burst * 0.9;

    if (composer) composer.render(dt);
    else {
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(skyScene, skyCam);
      renderer.render(scene, camera);
    }
    if (!shown) {
      shown = true;
      canvas.classList.add("on");
      document.body.classList.add("core-on");
    }
    adapt(dt);
  });

  return {
    morphTo,
    pulse,
    destroy() {
      off();
      io.disconnect();
      clearTimeout(skyTimer);
      bus?.removeEventListener("shape", onShape);
      anchors.forEach((a) => a.removeEventListener("click", pulse));
      removeEventListener("resize", resize);
      removeEventListener("asl:theme", look);
      sky.paused = false;
      sky.draw?.();
      document.body.classList.remove("core-on");
      composer?.dispose();
      bloom?.dispose();
      const mats = new Set();
      [scene, skyScene].forEach((sc) => sc.traverse((o) => {
        o.geometry?.dispose();
        if (o.material && !mats.has(o.material)) { mats.add(o.material); o.material.map?.dispose(); o.material.dispose(); }
      }));
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
