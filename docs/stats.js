// Cookie-free visitor counts: how often each page is opened, each lesson started and each quiz passed,
// per day. No cookies, no IDs, nothing personal: every count is just a number in Firestore
// (stats/{day}/c/{key}) that goes up by one, at most once per browser session. Browsers that ask not to
// be tracked (Do Not Track or Global Privacy Control) aren't counted. Only admins can read the numbers.
// Plain fetch, so counting doesn't load the Firebase SDK for everyone.
import { firebaseConfig, configured, emulators, EMU } from "./firebase-config.js";

// Days follow Sydney time, so a morning visit in Australia counts on that day rather than "yesterday" (UTC)
const SYD = (() => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }); } catch { return null; } })();
export const day = (d = new Date()) => (SYD ? SYD.format(d) : d.toISOString().slice(0, 10));
export const statKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9:-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const seen = new Set();

export function count(key) {
  if (typeof navigator === "undefined" || navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  const emu = emulators();
  if (!configured() && !emu) return;
  const k = statKey(key), d = day(), once = `asl-c:${d}:${k}`;
  if (!k || seen.has(once)) return;
  seen.add(once);
  try { if (sessionStorage.getItem(once)) return; sessionStorage.setItem(once, "1"); } catch {}
  const project = emu ? EMU.projectId : firebaseConfig.projectId;
  const root = emu ? `http://${EMU.firestore.join(":")}` : "https://firestore.googleapis.com";
  const url = `${root}/v1/projects/${project}/databases/(default)/documents:commit${emu ? "" : `?key=${firebaseConfig.apiKey}`}`;
  const document = `projects/${project}/databases/(default)/documents/stats/${d}/c/${k}`;
  fetch(url, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ writes: [{ transform: { document, fieldTransforms: [{ fieldPath: "n", increment: { integerValue: "1" } }] } }] }),
  }).catch(() => {});
}

// For the admin panel: the last `days` days of counts, as { day: { key: n } }
export async function readStats(firebase, days = 14) {
  const { sdk, db } = await firebase();
  const out = {};
  // step back six hours at a time, so days of 23 or 25 hours (daylight saving) are neither skipped nor doubled
  const seenDays = new Set();
  for (let t = Date.now(); seenDays.size < days; t -= 216e5) seenDays.add(day(new Date(t)));
  const list = [...seenDays].reverse();
  await Promise.all(list.map(async (d) => {
    const snap = await sdk.getDocs(sdk.collection(db, "stats", d, "c"));
    out[d] = Object.fromEntries(snap.docs.map((x) => [x.id, x.data().n || 0]));
  }));
  return { days: list, counts: out };
}
