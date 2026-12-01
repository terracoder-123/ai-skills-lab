// Progress follows a signed-in learner. It's kept in this browser and, once you sign in, in your account
// too (Firestore progress/{uid}). Signed out, nothing is uploaded.
// - Progress made while signed out joins your account the first time you sign in (best scores and every
//   streak day are kept, see merge() in sync.js).
// - On a shared computer it never mixes: the device remembers whose progress it holds, so the next
//   person to sign in gets only their own.
// - Signing out saves first, then clears this device; it all comes back when you sign in again.
import * as A from "./account.js";
import { progress, passedCount } from "./store.js";
import { merge } from "./sync.js";
import { lessons } from "./content.js";

const OWNER = "asl-progress-owner"; // the account this browser's progress belongs to
const MAX = 60000; // characters: far more than a whole course of progress needs
let uid = null, user = null, timer = 0, pending = null;
// Nothing is saved until the account's progress has loaded and been merged in: otherwise a save made
// while it loads (a quiz passed on a slow connection) could replace the account's progress with this
// device's.
let ready = false, loading = null;
const savers = new Set();

const parse = (s) => { try { const p = JSON.parse(s); return p && typeof p === "object" ? p : {}; } catch { return {}; } };
const owner = () => { try { return localStorage.getItem(OWNER); } catch { return null; } };
const setOwner = (id) => { try { id ? localStorage.setItem(OWNER, id) : localStorage.removeItem(OWNER); } catch {} };

// what other screens see about someone's progress (class rosters, certificates)
export const summary = (p) => ({ passed: passedCount(p, lessons), xp: Math.max(0, Math.round(p._xp?.total || 0)) });
export const onCloudSave = (fn) => savers.add(fn);
export const cloudUid = () => uid;

async function save() {
  const id = uid;
  if (!id || !ready) return;
  const { sdk, db } = await A.firebase();
  const p = progress.get(), data = JSON.stringify(p);
  if (data.length > MAX) return console.warn("Progress is too large to save");
  const s = summary(p);
  await sdk.setDoc(sdk.doc(db, "progress", id), { data, ...s, updatedAt: sdk.serverTimestamp() });
  savers.forEach((fn) => fn(s, id));
}
function later() {
  if (!ready) return void (user && !loading && startLoad(user)); // saved once loading finishes
  clearTimeout(timer);
  timer = setTimeout(() => { pending = save().catch((e) => console.warn("Progress not saved:", e?.code || e)); }, 1200);
}
// save straight away (certificates check the saved progress)
export async function saveNow() {
  clearTimeout(timer); timer = 0;
  if (!ready && user && !loading) startLoad(user);
  await loading;
  await pending;
  if (!ready) throw new Error("progress not loaded");
  await save();
}
// save now if a save is waiting (before signing out)
export async function flush() {
  if (timer) { clearTimeout(timer); timer = 0; await save().catch((e) => console.warn("Progress not saved:", e?.code || e)); }
  await pending;
}

async function load(u) {
  const { sdk, db } = await A.firebase();
  const snap = await sdk.getDoc(sdk.doc(db, "progress", u.uid));
  if (uid !== u.uid) return; // signed out meanwhile
  ready = true;
  const remote = snap.exists() ? parse(snap.data().data) : {};
  const mine = !owner() || owner() === u.uid; // this device's progress is yours (or nobody's yet)
  const local = progress.get();
  const next = mine ? merge(local, remote) : remote;
  setOwner(u.uid);
  if (JSON.stringify(next) !== JSON.stringify(local)) {
    progress.set(next); // saves too (asl:progress)
    dispatchEvent(new Event("asl:progress-loaded"));
  } else if (!snap.exists() || JSON.stringify(next) !== JSON.stringify(remote)) later();
}

function startLoad(u) {
  const run = (loading = load(u).catch((e) => console.warn("Progress not loaded:", e?.code || e))
    .finally(() => { if (loading === run) loading = null; }));
}

export function initCloud() {
  A.onAccount((st) => {
    const next = st.ready && st.user ? st.user.uid : null;
    if (next === uid) return;
    clearTimeout(timer);
    timer = 0;
    uid = next;
    user = st.user || null;
    ready = false;
    if (user) startLoad(user);
  });
  addEventListener("asl:progress", () => { if (uid) later(); });
}

// Delete the account: nothing more is saved, everything in the account goes, and so does this device's copy
export async function deleteEverything() {
  clearTimeout(timer);
  timer = 0;
  await pending;
  await A.deleteAccount();
  setOwner(null);
  progress.set({});
  dispatchEvent(new Event("asl:progress-loaded"));
}

// Sign out: save what's waiting, sign out, then clear this device (it's safe in the account)
export async function signOut() {
  const had = !!uid;
  await flush();
  await A.signOut();
  if (had && owner()) {
    setOwner(null);
    progress.set({});
    dispatchEvent(new Event("asl:progress-loaded"));
  }
}
