// Installing as an app and offline use. Registers the service worker (sw.js), offers a one-tap install
// where the browser supports it (or the Add to Home Screen steps on iPhone and iPad), and reports when
// the connection drops. Nothing here runs until initPWA() is called.
let deferred = null; // the browser's saved install prompt
const listeners = new Set();

const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// "installed" (running as the app), "prompt" (one-tap install), "ios" (show the steps) or "none"
export function installState() {
  if (standalone()) return "installed";
  if (deferred) return "prompt";
  if (ios()) return "ios";
  return "none";
}

export function onInstallChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const changed = () => listeners.forEach((fn) => fn(installState()));

export async function install() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  e.prompt();
  const { outcome } = await e.userChoice.catch(() => ({ outcome: "dismissed" }));
  changed();
  return outcome === "accepted";
}

export function initPWA({ onConnection } = {}) {
  const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if ("serviceWorker" in navigator && (location.protocol === "https:" || local))
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}), { once: true });
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; changed(); });
  addEventListener("appinstalled", () => { deferred = null; changed(); });
  addEventListener("offline", () => onConnection?.(false));
  addEventListener("online", () => onConnection?.(true));
}
