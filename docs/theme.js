// Light (white, with blue) or dark (dark blue, with red and pink) theme. A tiny inline script in each page's <head> picks the
// theme before the page paints: the visitor's own choice if they made one, otherwise their device
// setting. This module wires up the switch in the top bar and tells the animated sky when it changes.
const KEY = "asl-theme";
const root = typeof document !== "undefined" ? document.documentElement : null;

export const isDark = () => root?.dataset.theme === "dark";

// The night sky's base and cloud colours for the current theme, as [r, g, b] from 0 to 1
export function skyColours() {
  const cs = getComputedStyle(root);
  const v = (name, fallback) => (cs.getPropertyValue(name).trim() || fallback).split(/[\s,]+/).map(Number);
  return { night: v("--sky-night", "0 0 0"), cloud: v("--sky-cloud", "0.75 0.75 0.75") };
}

const saved = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};

function apply(theme) {
  const dark = theme === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#060e24" : "#ffffff");
  for (const b of document.querySelectorAll("[data-theme-toggle]")) b.setAttribute("aria-checked", String(dark));
  dispatchEvent(new CustomEvent("asl:theme", { detail: root.dataset.theme }));
}

export function initTheme() {
  if (!root) return;
  apply(isDark() ? "dark" : "light");
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("[data-theme-toggle]")) return;
    const next = isDark() ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch {}
    apply(next);
  });
  // follow the device setting until the visitor picks a theme themselves
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", (e) => {
    if (!saved()) apply(e.matches ? "dark" : "light");
  });
}
