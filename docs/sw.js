// Service worker: makes AI Skills Lab installable and usable offline.
// Online, every request goes to the network first, so updates show up straight away, and a copy is kept.
// Offline (or on a very slow connection) the copies are used. The file list and version below are
// written by build.mjs, so run it after changing files; the version changes whenever a file does.
const VERSION = "109b5d494c82"; // build:version
const PRECACHE = ["./","account.js","app.js","assets/guide-hoodie.webp","assets/guide-mouth.webp","assets/guide.webp","buddy.js","certificate.js","classroom.js","cloud.js","community-ui.js","community.js","content.js","core.js","daily.js","extras.js","firebase-config.js","fonts/jetbrains-mono.woff2","fonts/manrope.woff2","fonts/orbitron.woff2","fonts/space-grotesk.woff2","fx.js","guide-tips.js","guide.js","looks.js","manifest.webmanifest","nebula.js","profile.js","pwa.js","stats.js","store.js","style.css","sync.js","teach.js","theme.js","vendor/three/addons/postprocessing/EffectComposer.js","vendor/three/addons/postprocessing/MaskPass.js","vendor/three/addons/postprocessing/Pass.js","vendor/three/addons/postprocessing/RenderPass.js","vendor/three/addons/postprocessing/ShaderPass.js","vendor/three/addons/postprocessing/UnrealBloomPass.js","vendor/three/addons/shaders/CopyShader.js","vendor/three/addons/shaders/LuminosityHighPassShader.js","vendor/three/three.module.min.js","vendor/uqr/qr.js","visuals.js","xp.js"]; // build:precache
const CACHE = "asl-" + VERSION;
const FONTS = "asl-fonts";
const SLOW_MS = 4000;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("asl-") && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && !url.pathname.startsWith("/__/")) e.respondWith(fresh(req)); // /__/ is Firebase's own sign-in pages
  else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") e.respondWith(font(req));
});

const scopePath = () => new URL(self.registration.scope).pathname;

// The saved copy of a request; a visit to the home page can also use the saved app shell
async function saved(cache, req) {
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const path = new URL(req.url).pathname;
  if (req.mode === "navigate" && (path === scopePath() || path === scopePath() + "index.html")) return cache.match("./");
  return undefined;
}

// Network first, with a copy saved; the copy when the network fails or is too slow
async function fresh(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then((res) => {
    if (res.ok && res.type === "basic") cache.put(req, res.clone());
    return res;
  });
  net.catch(() => {});
  try {
    const res = await Promise.race([net, new Promise((r) => setTimeout(r, SLOW_MS, null))]);
    if (res) return res;
    return (await saved(cache, req)) || (await net);
  } catch {
    return (await saved(cache, req)) || offline(req);
  }
}

// Google Fonts: use the saved copy at once and refresh it in the background
async function font(req) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(req);
  const net = fetch(req)
    .then((res) => { if (res.ok || res.type === "opaque") cache.put(req, res.clone()); return res; })
    .catch(() => hit || Response.error());
  return hit || net;
}

function offline(req) {
  if (req.mode !== "navigate") return Response.error();
  const home = scopePath();
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline · AI Skills Lab</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050816;color:#eef0ff;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}a{color:#67e8f9}</style></head>
<body><main><h1>You're offline</h1><p>This page hasn't been saved on this device yet.<br>The course, quizzes and Kai still work offline.</p><p><a href="${home}">Open AI Skills Lab</a></p></main></body></html>`,
  { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
