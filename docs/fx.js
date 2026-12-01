// Site-wide motion layer: animated nebula sky, scroll reveals, split-text headings, decoding
// labels, counters, cursor follower, card spotlight + 3D tilt, magnetic buttons, page sweep and
// the first-visit boot sequence. No dependencies.
// Safe to import in Node (build.mjs / test.mjs import app.js, which imports this): nothing
// touches the DOM until init() runs in a browser.
import { NEBULA_VERT, NEBULA_FRAG } from "./nebula.js";
import { initTheme, isDark, skyColours } from "./theme.js";
import { count as countVisit } from "./stats.js";

const W = typeof window !== "undefined" && typeof document !== "undefined";
const mq = (q) => W && matchMedia(q).matches;
export const reduced = () => mq("(prefers-reduced-motion: reduce)");
const finePointer = () => mq("(hover: hover) and (pointer: fine)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Shared clock and input, so the home-page core (core.js) moves in sync with the sky.
// px/py: raw pointer in NDC (-1..1, y up). mx/my: smoothed. scroll: smoothed scrollY / innerHeight.
// vy: smoothed scroll velocity in px per frame. moved: time of the last pointer move.
export const clock = { t0: W ? performance.now() : 0, get t() { return (performance.now() - this.t0) / 1000; } };
export const input = { x: -1, y: -1, px: 0, py: 0, mx: 0, my: 0, scroll: 0, sy: 0, vy: 0, moved: 0 }; // x/y: raw client pixels
export const sky = { paused: false, draw: null };
export const bus = W ? new EventTarget() : null; // "shape" events: the story section tells the 3D core what to become

// ---------- one requestAnimationFrame loop for every effect ----------
const subs = new Set();
let rafId = 0, last = 0;
export function onFrame(fn) {
  subs.add(fn);
  if (!rafId && W) { last = performance.now(); rafId = requestAnimationFrame(loop); }
  return () => subs.delete(fn);
}
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const y = scrollY;
  input.mx += (input.px - input.mx) * (1 - Math.exp(-dt * 5));
  input.my += (input.py - input.my) * (1 - Math.exp(-dt * 5));
  input.vy += (y - input.sy - input.vy) * (1 - Math.exp(-dt * 10));
  input.sy = y;
  input.scroll += (y / innerHeight - input.scroll) * (1 - Math.exp(-dt * 4));
  for (const fn of subs) fn(dt, now);
  rafId = subs.size ? requestAnimationFrame(loop) : 0;
}

// ---------- boot gate: hero animations wait for the intro to open ----------
let booted = true;
const bootWaiters = [];
export const whenBooted = (fn) => (booted ? fn() : bootWaiters.push(fn));

// ---------- nebula sky (raw WebGL, half resolution, 30fps) ----------
function program(gl, vs, fs) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const p = gl.createProgram();
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

function startSky() {
  const host = document.querySelector(".bg");
  if (!host) return;
  const c = document.createElement("canvas");
  c.className = "bg-gl";
  const gl = c.getContext("webgl", { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: "low-power" });
  const prog = gl && program(gl, NEBULA_VERT, NEBULA_FRAG);
  if (!prog) return;
  host.prepend(c);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "position");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);
  const u = (n) => gl.getUniformLocation(prog, n);
  const uRes = u("uRes"), uTime = u("uTime"), uMouse = u("uMouse"), uScroll = u("uScroll"), uDark = u("uDark"), uNight = u("uNight"), uNightCloud = u("uNightCloud");
  let sc = skyColours();
  let lost = false;
  const size = () => {
    const s = innerWidth < 760 ? 0.45 : 0.5;
    const w = Math.min(1280, Math.round(innerWidth * s)), h = Math.max(1, Math.round((w * innerHeight) / innerWidth));
    c.width = w;
    c.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  };
  const draw = () => {
    if (lost) return;
    gl.uniform1f(uTime, clock.t);
    gl.uniform2f(uMouse, input.mx, input.my);
    gl.uniform1f(uScroll, input.scroll);
    gl.uniform1f(uDark, isDark() ? 1 : 0);
    gl.uniform3fv(uNight, sc.night);
    gl.uniform3fv(uNightCloud, sc.cloud);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; c.remove(); });
  addEventListener("resize", () => { size(); draw(); });
  addEventListener("asl:theme", () => { sc = skyColours(); draw(); });
  size();
  draw();
  sky.draw = draw;
  document.documentElement.classList.add("sky-on");
  if (reduced()) return; // a single still frame
  let acc = 0;
  onFrame((dt) => {
    if (sky.paused || document.hidden) return;
    if ((acc += dt) < 1 / 30) return;
    acc = 0;
    draw();
  });
}

// ---------- scroll reveal ----------
const REVEAL = ".card, .lesson > section, .callout, .widget, .kids, .sim-col, .quiz fieldset, .rules li, .post > p, .post > ul, .post .prompt-box, .doc > section, .holo";
let io;
export function reveal(root) {
  if (!W || !root || !("IntersectionObserver" in window) || reduced()) return;
  io ||= new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    io.unobserve(e.target);
    setTimeout(() => { e.target.classList.remove("reveal", "in"); e.target.style.transitionDelay = ""; }, 1200);
  }), { rootMargin: "0px 0px -40px 0px" });
  root.querySelectorAll(REVEAL).forEach((el) => {
    if (el.classList.contains("reveal")) return;
    el.classList.add("reveal");
    const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.transitionDelay = (i % 6) * 70 + "ms";
    io.observe(el);
  });
}

// One-shot "when this scrolls into view" trigger
let seen;
function whenSeen(el, fn) {
  seen ||= new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target._seen?.();
  }), { rootMargin: "0px 0px -10% 0px" });
  el._seen = fn;
  seen.observe(el);
}

// ---------- split headings into words that rise in ----------
function splitWords(el) {
  if (el.dataset.split) return;
  el.dataset.split = "1";
  let i = 0;
  const word = (text) => {
    const w = document.createElement("span");
    w.className = "w";
    const inner = document.createElement("span");
    inner.className = "wi";
    inner.style.setProperty("--i", i++);
    inner.textContent = text;
    w.append(inner);
    return w;
  };
  const walk = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of n.textContent.split(/(\s+)/)) {
          if (!part) continue;
          frag.append(/^\s+$/.test(part) ? part : word(part));
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        // gradient phrases stay whole (one continuous gradient) and fade in instead
        if (n.classList.contains("grad")) { n.classList.add("gw"); n.style.setProperty("--i", i++); }
        else walk(n);
      }
    }
  };
  walk(el);
  el.classList.add("split-ready");
}

// ---------- labels that decode from random glyphs ----------
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&+=<>/";
export function decode(el) {
  const nodes = [];
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) nodes.push([tw.currentNode, tw.currentNode.textContent]);
  const total = nodes.reduce((n, [, s]) => n + s.length, 0);
  if (!total) return;
  const dur = Math.min(1300, 400 + total * 20), t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    let k = Math.floor(p * total);
    for (const [node, s] of nodes) {
      let out = "";
      for (let j = 0; j < s.length; j++, k--) out += k > 0 || s[j] === " " || p === 1 ? s[j] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      node.textContent = out;
    }
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- numbers that count up ----------
function count(el) {
  const to = Number(el.dataset.count);
  if (!Number.isFinite(to)) return;
  const t0 = performance.now(), dur = 1500;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = Math.round(to * (p === 1 ? 1 : 1 - Math.pow(2, -10 * p))).toLocaleString("en-GB");
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- CRAFT chips orbiting the hero core ----------
function orbit(box) {
  const chips = [...box.children];
  let a = 0, w = box.clientWidth;
  const ro = new ResizeObserver(() => (w = box.clientWidth));
  ro.observe(box);
  chips.forEach((c) => { c.style.left = "50%"; c.style.top = "50%"; });
  const tilt = -0.22, ct = Math.cos(tilt), st = Math.sin(tilt);
  const off = onFrame((dt) => {
    if (!box.isConnected) { ro.disconnect(); return off(); }
    a += dt * 0.32;
    const rx = w * 0.52, ry = w * 0.15;
    chips.forEach((c, i) => {
      const t = a + (i / chips.length) * Math.PI * 2;
      const x0 = Math.cos(t) * rx, y0 = Math.sin(t) * ry, z = Math.sin(t);
      const x = x0 * ct - y0 * st, y = x0 * st + y0 * ct;
      const depth = (z + 1) / 2;
      c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(0.74 + 0.26 * depth).toFixed(3)})`;
      c.style.opacity = (0.35 + 0.65 * depth).toFixed(3);
      c.style.zIndex = depth > 0.5 ? "3" : "1";
    });
  });
}

// ---------- scroll-linked effects (registered per page) ----------
const effects = new Set();
function runEffects(dt) {
  for (const fn of effects) if (fn(dt) === false) effects.delete(fn);
}
function registerScrollFx(root) {
  const hero = root.querySelector(".hero");
  if (hero) {
    let lastP = -1;
    effects.add(() => {
      if (!hero.isConnected) return false;
      const r = hero.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height), 0, 1);
      if (Math.abs(p - lastP) > 0.001) hero.style.setProperty("--hp", (lastP = p).toFixed(3));
    });
  }
  const path = root.querySelector(".path");
  if (path) {
    const cards = [...path.querySelectorAll(".lv")];
    let lastP = -1;
    effects.add(() => {
      if (!path.isConnected) return false;
      const r = path.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3), 0, 1);
      if (Math.abs(p - lastP) < 0.002) return;
      path.style.setProperty("--p", (lastP = p).toFixed(3));
      cards.forEach((c, i) => c.classList.toggle("lit", p >= (i + 0.4) / cards.length));
    });
  }
  // pinned story: scroll progress picks the step, its label and the core's shape
  const story = root.querySelector(".story");
  if (story) {
    const steps = [...story.querySelectorAll(".story-steps > li")];
    const tabs = [...story.querySelectorAll(".story-nav span")];
    const bar = story.querySelector(".story-progress i"), label = story.querySelector(".stage-label b");
    const show = (i) => {
      steps.forEach((s, k) => s.classList.toggle("on", k === i));
      tabs.forEach((t, k) => t.classList.toggle("on", k === i));
      if (label) label.textContent = steps[i].dataset.label;
      story.dataset.core = steps[i].dataset.shape;
    };
    // a keyboard user tabbing into a hidden step brings it forward
    story.addEventListener("focusin", (e) => { const i = steps.indexOf(e.target.closest(".story-steps > li")); if (i >= 0) show(i); });
    let last = -1;
    effects.add(() => {
      if (!story.isConnected) return false;
      const r = story.getBoundingClientRect(), vh = innerHeight, span = r.height - vh;
      if (span < vh * 0.5) return; // not pinned (phones, reduced motion)
      const p = clamp(-r.top / span, 0, 1);
      if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`;
      if (r.top > vh * 0.5 || r.bottom < vh * 0.5) return; // only steer the core while the story fills the screen
      const i = Math.min(steps.length - 1, Math.floor(p * steps.length));
      if (i === last) return;
      last = i;
      show(i);
      bus.dispatchEvent(new CustomEvent("shape", { detail: steps[i].dataset.shape }));
    });
  }
  // the topic ticker speeds up with scrolling and follows its direction
  const track = root.querySelector(".ticker-track");
  if (track) {
    let rate = 1;
    effects.add((dt) => {
      if (!track.isConnected) return false;
      const anim = track.getAnimations?.()[0];
      if (!anim) return;
      const v = input.vy;
      const target = Math.abs(v) > 0.6 ? Math.sign(v) * (1 + Math.min(Math.abs(v) * 0.12, 5)) : Math.sign(rate || 1);
      rate += (target - rate) * (1 - Math.exp(-dt * 4));
      anim.playbackRate = rate;
    });
  }
}

// Called after every page render (app.js view) and once on the static SEO pages.
export function enhance(root) {
  if (!W || !root) return;
  reveal(root);
  if (reduced()) return;
  root.querySelectorAll("[data-count]").forEach((el) => (el.textContent = "0"));
  whenBooted(() => {
    root.querySelectorAll(".split").forEach((el) => { splitWords(el); whenSeen(el, () => el.classList.add("in")); });
    root.querySelectorAll("[data-decode]").forEach((el) => whenSeen(el, () => decode(el)));
    root.querySelectorAll("[data-count]").forEach((el) => whenSeen(el, () => count(el)));
  });
  root.querySelectorAll("[data-orbit]").forEach(orbit);
  registerScrollFx(root);
}

// ---------- cursor follower ----------
function cursor() {
  const ring = document.createElement("div"), dot = document.createElement("div"), label = document.createElement("span");
  ring.className = "cursor";
  dot.className = "cursor-dot";
  label.className = "cursor-label";
  ring.append(label);
  ring.setAttribute("aria-hidden", "true");
  dot.setAttribute("aria-hidden", "true");
  document.body.append(ring, dot);
  const html = document.documentElement;
  let x = -100, y = -100, rx = -100, ry = -100;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX;
    y = e.clientY;
    if (!html.classList.contains("cursor-on")) { rx = x; ry = y; html.classList.add("cursor-on"); }
  }, { passive: true });
  html.addEventListener("mouseleave", () => html.classList.remove("cursor-on"));
  const HOT = "a, button, summary, label.opt, .chip, [data-tip], [data-cursor], .hero-visual";
  const TEXT = "input:not([type=radio]):not([type=checkbox]), textarea, select";
  document.addEventListener("pointerover", (e) => {
    const t = e.target;
    if (!t.closest) return;
    const txt = t.closest(TEXT), hot = !txt && t.closest(HOT);
    const lab = hot && (hot.dataset.cursor || (hot.matches(".post-card") ? "Read" : hot.matches(".lv, .lesson-card") ? "Start" : hot.matches(".tile.link") ? "Open" : hot.matches(".hero-visual") ? "Pulse" : ""));
    ring.classList.toggle("hot", !!hot);
    ring.classList.toggle("txt", !!txt);
    ring.classList.toggle("lab", !!lab);
    label.textContent = lab || "";
  });
  addEventListener("pointerdown", () => ring.classList.add("down"));
  addEventListener("pointerup", () => ring.classList.remove("down"));
  onFrame((dt) => {
    const k = 1 - Math.exp(-dt * 16);
    rx += (x - rx) * k;
    ry += (y - ry) * k;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  });
}

// ---------- card spotlight, 3D tilt and magnetic buttons ----------
function hover() {
  const TILT = ".tile.link, .lv, .post-card, .bdg, .stat, [data-tilt]";
  const MAG = ".btn.primary, .fab, [data-magnetic]";
  let card = null, tilt = null, mag = null, ev = null, queued = false;
  const reset = (el) => { if (el) { el.style.transform = ""; el.classList.remove("tilting"); } };
  const apply = () => {
    queued = false;
    const e = ev;
    if (card?.isConnected) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
      card.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
    }
    if (tilt?.isConnected) {
      const r = tilt.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      tilt.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 9).toFixed(2)}deg) rotateY(${((px - 0.5) * 11).toFixed(2)}deg) translate3d(0, -4px, 0)`;
    }
    if (mag?.isConnected) {
      const r = mag.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      mag.style.transform = `translate3d(${clamp(dx * 0.22, -10, 10).toFixed(1)}px, ${clamp(dy * 0.3, -7, 7).toFixed(1)}px, 0)`;
    }
  };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !e.target.closest) return;
    card = e.target.closest(".card");
    const t = e.target.closest(TILT);
    if (t !== tilt) { reset(tilt); tilt = t; tilt?.classList.add("tilting"); }
    const m = e.target.closest(MAG);
    if (m !== mag) { reset(mag); mag = m; }
    ev = e;
    if (!queued) { queued = true; requestAnimationFrame(apply); }
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { reset(tilt); reset(mag); tilt = mag = null; });
}

// ---------- page change: neon scan line + view transition ----------
export function sweep() {
  if (!W || reduced()) return;
  let s = document.querySelector(".scan");
  if (!s) {
    s = document.createElement("div");
    s.className = "scan";
    s.setAttribute("aria-hidden", "true");
    document.body.append(s);
  }
  s.classList.remove("go");
  void s.offsetWidth;
  s.classList.add("go");
}

export function transition(update) {
  if (!W || reduced() || !document.startViewTransition) return void update();
  try {
    // a quick second click skips the first animation: the page still changes, so the skip isn't an error
    const t = document.startViewTransition(update);
    t.ready.catch(() => {});
    t.finished.catch(() => {});
  } catch { update(); }
}

// ---------- first-visit boot sequence (home page, once per session) ----------
function boot() {
  const b = document.querySelector(".boot");
  if (!b) return;
  const html = document.documentElement;
  if (html.classList.contains("no-boot") || reduced()) return void b.remove();
  booted = false;
  html.classList.add("booting");
  const pct = b.querySelector(".boot-pct");
  b.querySelectorAll("[data-decode]").forEach(decode);
  const t0 = performance.now(), dur = 1250;
  const finish = () => {
    b.classList.add("done");
    html.classList.remove("booting");
    try { sessionStorage.setItem("asl-booted", "1"); } catch {}
    setTimeout(() => {
      booted = true;
      bootWaiters.splice(0).forEach((f) => f());
      dispatchEvent(new Event("asl:booted"));
    }, 160);
    setTimeout(() => b.remove(), 1100);
  };
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    if (pct) pct.textContent = String(Math.round(e * 100)).padStart(3, "0");
    b.style.setProperty("--bp", e.toFixed(3));
    p < 1 ? requestAnimationFrame(step) : finish();
  };
  requestAnimationFrame(step);
}

// ---------- start ----------
function init() {
  input.sy = scrollY;
  input.scroll = scrollY / innerHeight;
  initTheme();
  boot();
  startSky();
  if (!reduced()) {
    addEventListener("pointermove", (e) => {
      input.x = e.clientX;
      input.y = e.clientY;
      input.px = (e.clientX / innerWidth) * 2 - 1;
      input.py = -((e.clientY / innerHeight) * 2 - 1);
      input.moved = performance.now();
    }, { passive: true });
    if (finePointer()) { cursor(); hover(); }
    onFrame(runEffects);
  }
  // The static SEO pages have no router, so enhance their content here.
  if (!document.getElementById("app")) {
    enhance(document.querySelector("main"));
    // on narrow screens the tabs scroll sideways: show the one this page belongs to
    const tab = document.querySelector(".nav-static a.active"), nav = tab?.parentElement;
    if (nav && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
    countVisit(`page:${location.pathname.replace(/^\/|\/$/g, "") || "home"}`);
  }
}
if (W) init();
