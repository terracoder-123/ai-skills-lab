// Move progress to another device with no account and no server. Progress is packed small, compressed
// and carried inside the link itself, after the "#", so it never reaches any server. The link is also
// shown as a QR code. The other device opens it and merges it with what it already has.
// Pure logic (test.mjs checks it); app.js draws the screens.
import { lessons } from "./content.js";
import { shiftDay } from "./xp.js";

const pad = (n) => String(n).padStart(2, "0");
const dayN = (key) => { const [y, m, d] = key.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const dayK = (n) => { const d = new Date(n * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const num = (v, max) => (Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), max) : 0);
const str = (v, max = 40) => (typeof v === "string" ? v.slice(0, max) : "");
// sorted day keys as a first day number and then gaps: ["2026-11-28", "2026-11-29"] -> [20785, 1]
const gaps = (keys) => keys.map(dayN).sort((a, b) => a - b).map((n, i, a) => (i ? n - a[i - 1] : n));
const ungaps = (g) => {
  const out = [];
  for (const [i, v] of (Array.isArray(g) ? g : []).slice(0, 120).entries()) {
    const n = i ? out[i - 1] + num(v, 400) : num(v, 1e6);
    if (i && n === out[i - 1]) continue;
    out.push(n);
  }
  return out;
};

// A compact copy of the progress (about 150 bytes for a busy learner)
export function pack(p, name = "") {
  const o = { v: 1, l: lessons.map((l) => (p[l.id] ? String(Math.min(9, p[l.id].best)) : "-")).join("") };
  if (p._game) o.g = [p._game.best, p._game.total];
  if (p._final) o.f = [p._final.best, p._final.total];
  if (p._xp) o.x = [p._xp.total, p._xp.streak, p._xp.best, gaps(p._xp.days || [])];
  if (p._daily) {
    const keys = Object.keys(p._daily.days || {}).sort();
    o.d = [p._daily.count, p._daily.wins, gaps(keys), keys.map((k) => (p._daily.days[k] ? 1 : 0)).join("")];
  }
  if (p._kai) o.k = [p._kai.color, p._kai.face, p._kai.head, p._kai.badge];
  if (name) o.n = name.slice(0, 60);
  return o;
}

// Back to a normal progress object. Anyone can make a link, so every value is checked.
export function unpack(o) {
  if (!o || o.v !== 1 || typeof o.l !== "string") throw new Error("not an AI Skills Lab progress code");
  const p = {};
  lessons.forEach((l, i) => {
    const c = o.l[i];
    if (/^[0-9]$/.test(c || "")) p[l.id] = { best: Math.min(Number(c), l.quiz.length), total: l.quiz.length };
  });
  const score = (a) => { const total = num(a?.[1], 100); return total ? { best: Math.min(num(a[0], 100), total), total } : null; };
  if (o.g && score(o.g)) p._game = score(o.g);
  if (o.f && score(o.f)) p._final = score(o.f);
  if (Array.isArray(o.x)) {
    const days = ungaps(o.x[3]).map(dayK).slice(-60);
    p._xp = { total: num(o.x[0], 1e6), streak: num(o.x[1], 1e4), best: num(o.x[2], 1e4), last: days.at(-1) || null, days };
  }
  if (Array.isArray(o.d)) {
    const keys = ungaps(o.d[2]).map(dayK).slice(-60), res = str(o.d[3], 200);
    p._daily = { days: Object.fromEntries(keys.map((k, i) => [k, res[i] === "1" ? 1 : 0])), count: num(o.d[0], 1e5), wins: num(o.d[1], 1e5) };
  }
  if (Array.isArray(o.k)) p._kai = { color: str(o.k[0]) || "navy", face: str(o.k[1]), head: str(o.k[2]), badge: str(o.k[3]) };
  return { p, name: str(o.n, 60) };
}

// ----- link codes: "z" + base64url(deflated JSON), or "j" + base64url(JSON) where compression is missing -----
const b64u = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export async function encodeProgress(p, name) {
  const json = new TextEncoder().encode(JSON.stringify(pack(p, name)));
  let z = null;
  if (typeof CompressionStream !== "undefined") z = await pipe(json, new CompressionStream("deflate-raw")).catch(() => null);
  return z && z.length < json.length ? "z" + b64u(z) : "j" + b64u(json);
}

export async function decodeProgress(code) {
  if (!/^[zj][\w-]{4,3000}$/.test(code || "")) throw new Error("not a progress code");
  const bytes = unb64u(code.slice(1));
  const json = code[0] === "z" ? await pipe(bytes, new DecompressionStream("deflate-raw")) : bytes;
  return unpack(JSON.parse(new TextDecoder().decode(json)));
}

// Pull the code out of a pasted link (or a bare code)
export const codeFrom = (text) => (String(text).trim().match(/(?:#\/sync\/)?([zj][\w-]{4,3000})\s*$/) || [])[1] || "";

// ----- merging: keep the best of both devices -----
export function merge(a, b) {
  const out = { ...a };
  for (const l of lessons) {
    const x = a[l.id], y = b[l.id];
    if (x || y) out[l.id] = { best: Math.max(x?.best || 0, y?.best || 0), total: l.quiz.length };
  }
  for (const k of ["_game", "_final"]) {
    const x = a[k], y = b[k];
    if (x || y) out[k] = (x?.best || 0) / (x?.total || 1) >= (y?.best || 0) / (y?.total || 1) ? x || y : y;
  }
  if (a._xp || b._xp) {
    const days = [...new Set([...(a._xp?.days || []), ...(b._xp?.days || [])])].sort().slice(-60);
    const last = days.at(-1) || null;
    let streak = 0;
    for (let i = days.length - 1, k = last; i >= 0 && days[i] === k; i--, k = shiftDay(k, -1)) streak++;
    // XP takes the larger total rather than the sum, so moving the same progress twice never doubles it
    out._xp = { total: Math.max(a._xp?.total || 0, b._xp?.total || 0), streak, best: Math.max(a._xp?.best || 0, b._xp?.best || 0, streak), last, days };
  }
  if (a._daily || b._daily) {
    const days = { ...(b._daily?.days || {}) };
    for (const [k, v] of Object.entries(a._daily?.days || {})) days[k] = Math.max(v, days[k] ?? 0);
    const keys = Object.keys(days).sort().slice(-60);
    out._daily = {
      days: Object.fromEntries(keys.map((k) => [k, days[k]])),
      count: Math.max(a._daily?.count || 0, b._daily?.count || 0, keys.length),
      wins: Math.max(a._daily?.wins || 0, b._daily?.wins || 0, keys.filter((k) => days[k]).length),
    };
  }
  if (!a._kai && b._kai) out._kai = b._kai;
  return out;
}

// QR code as a crisp SVG string: dark modules on white, merged into runs to keep it small
export function qrSvg(encodeFn, text) {
  const { data, size } = encodeFn(text, { ecc: "M", border: 3 });
  let d = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let w = 1;
      while (row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w - 1;
    }
  });
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code with your progress link"><rect width="${size}" height="${size}" fill="#fff"/><path fill="#0b1030" d="${d}"/></svg>`;
}
