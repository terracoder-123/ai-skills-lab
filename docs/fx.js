// Small shared helpers for motion, kept calm on purpose: the pointer position (Kai's eyes follow it)
// and one requestAnimationFrame loop that Kai's rig runs on. Kai and the quiz celebrations are the
// only things that move; there are no scroll, cursor or page-change effects.
// Safe to import in Node (build.mjs / test.mjs import app.js, which imports this).

const W = typeof window !== "undefined" && typeof document !== "undefined";
export const reduced = () => W && matchMedia("(prefers-reduced-motion: reduce)").matches;

// x/y: the pointer in client pixels. moved: time of the last pointer move.
export const input = { x: -1, y: -1, moved: 0 };

// one requestAnimationFrame loop for everything that animates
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
  for (const fn of subs) fn(dt, now);
  rafId = subs.size ? requestAnimationFrame(loop) : 0;
}

// Called after every page render (app.js view). Nothing to add now that pages don't animate in.
export function enhance() {}

if (W && !reduced()) {
  addEventListener("pointermove", (e) => {
    input.x = e.clientX;
    input.y = e.clientY;
    input.moved = performance.now();
  }, { passive: true });
}
