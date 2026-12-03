// Community blog posts, Kai's settings and user roles, stored in Firestore (firestore.rules says who
// may do what). Public reads (published posts, Kai's settings) use Firestore's REST API, so visitors
// never download the Firebase SDK; anything signed in goes through account.js.
import { firebaseConfig, configured, emulators, EMU } from "./firebase-config.js";
import { firebase, current } from "./account.js";

// ---------- rules shared with firestore.rules (test.mjs and test-rules.mjs check them) ----------
export const LIMITS = { title: [4, 120], body: [80, 20000], tips: 12, tip: [2, 140], greeting: [0, 220], announcement: [0, 180] };
export const KAI_DEFAULTS = { tips: [], greeting: "", announcement: "", buddy: true };

export function checkPost({ title = "", body = "" } = {}) {
  const t = title.trim(), b = body.trim(), out = [];
  if (t.length < LIMITS.title[0]) out.push(`Give your post a title (at least ${LIMITS.title[0]} characters).`);
  if (t.length > LIMITS.title[1]) out.push(`Keep the title under ${LIMITS.title[1]} characters.`);
  if (b.length < LIMITS.body[0]) out.push(`Write a little more: at least ${LIMITS.body[0]} characters.`);
  if (b.length > LIMITS.body[1]) out.push(`That's too long: keep it under ${LIMITS.body[1].toLocaleString("en")} characters.`);
  return out;
}

export function checkKai({ tips = [], greeting = "", announcement = "" } = {}) {
  const out = [];
  if (tips.length > LIMITS.tips) out.push(`Kai can rotate up to ${LIMITS.tips} lines.`);
  tips.forEach((t, i) => { if (t.length < LIMITS.tip[0] || t.length > LIMITS.tip[1]) out.push(`Line ${i + 1} should be ${LIMITS.tip[0]} to ${LIMITS.tip[1]} characters.`); });
  if (greeting.length > LIMITS.greeting[1]) out.push(`Keep the greeting under ${LIMITS.greeting[1]} characters.`);
  if (announcement.length > LIMITS.announcement[1]) out.push(`Keep the announcement under ${LIMITS.announcement[1]} characters.`);
  return out;
}

// ---------- public reads over REST ----------
const base = () => emulators()
  ? `http://${EMU.firestore.join(":")}/v1/projects/${EMU.projectId}/databases/(default)/documents`
  : `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;
const key = () => (emulators() ? "" : `key=${encodeURIComponent(firebaseConfig.apiKey)}`);
export const online = () => configured() || emulators();

// Firestore's REST value format to plain values (timestamps become milliseconds)
export function fromFs(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromFs);
  if ("mapValue" in v) return fields(v.mapValue.fields);
  return null;
}
const fields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromFs(v)]));
const docOf = (d) => ({ id: d.name.split("/").pop(), ...fields(d.fields) });

const KAI_CACHE = "asl-kai-settings";
export function cachedKai() {
  try { return { ...KAI_DEFAULTS, ...JSON.parse(localStorage.getItem(KAI_CACHE))?.data }; } catch { return { ...KAI_DEFAULTS }; }
}
export async function fetchKai() {
  if (!online()) return { ...KAI_DEFAULTS };
  const r = await fetch(`${base()}/settings/kai?${key()}`);
  const data = r.ok ? fields((await r.json()).fields) : r.status === 404 ? {} : null;
  if (data === null) throw new Error("Kai settings unavailable: " + r.status);
  const out = { ...KAI_DEFAULTS, ...data };
  try { localStorage.setItem(KAI_CACHE, JSON.stringify({ at: Date.now(), data: out })); } catch {}
  return out;
}

export async function publishedPosts() {
  if (!online()) return [];
  const r = await fetch(`${base()}:runQuery?${key()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "posts" }], where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "published" } } }, limit: 200 } }),
  });
  if (!r.ok) throw new Error("Posts unavailable: " + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => docOf(x.document)).sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
}

export async function publishedPost(id) {
  if (!online() || !/^[\w-]{1,64}$/.test(id)) return null;
  const r = await fetch(`${base()}/posts/${id}?${key()}`);
  if (!r.ok) return null;
  const p = docOf(await r.json());
  return p.status === "published" ? p : null;
}

// ---------- signed-in actions (Firebase SDK) ----------
const ms = (t) => (t?.toMillis ? t.toMillis() : t || 0);
const plain = (snap) => { const d = snap.data(); return { id: snap.id, ...d, createdAt: ms(d.createdAt), updatedAt: ms(d.updatedAt), publishedAt: ms(d.publishedAt) }; };
const byNewest = (a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
const me = () => {
  const { user, profile } = current();
  if (!user) throw new Error("Please sign in first.");
  return { uid: user.uid, name: (profile?.name || "Learner").slice(0, 80), emoji: profile?.emoji || "" };
};

// A new post: people's posts wait for review; admins can publish straight away as an official post
export async function submitPost({ title, body }, { official = false } = {}) {
  const { sdk, db } = await firebase();
  const u = me(), now = sdk.serverTimestamp();
  const post = { title: title.trim(), body: body.trim(), authorUid: u.uid, authorName: u.name, authorEmoji: u.emoji, status: official ? "published" : "pending", official, createdAt: now, updatedAt: now };
  if (official) post.publishedAt = now;
  return (await sdk.addDoc(sdk.collection(db, "posts"), post)).id;
}

// An author edits their own post that isn't published yet; it goes back for review
export async function updateMyPost(id, { title, body }) {
  const { sdk, db } = await firebase();
  await sdk.updateDoc(sdk.doc(db, "posts", id), { title: title.trim(), body: body.trim(), status: "pending", note: "", updatedAt: sdk.serverTimestamp() });
}

export async function myPosts() {
  const { sdk, db } = await firebase();
  const snap = await sdk.getDocs(sdk.query(sdk.collection(db, "posts"), sdk.where("authorUid", "==", me().uid)));
  return snap.docs.map(plain).sort(byNewest);
}

export async function getPost(id) {
  const { sdk, db } = await firebase();
  const snap = await sdk.getDoc(sdk.doc(db, "posts", id));
  return snap.exists() ? plain(snap) : null;
}

export async function deletePost(id) {
  const { sdk, db } = await firebase();
  await sdk.deleteDoc(sdk.doc(db, "posts", id));
}

// ----- admins -----
export async function postsByStatus(status) {
  const { sdk, db } = await firebase();
  const snap = await sdk.getDocs(sdk.query(sdk.collection(db, "posts"), sdk.where("status", "==", status)));
  return snap.docs.map(plain).sort(byNewest);
}

export async function moderate(id, status, note = "") {
  const { sdk, db } = await firebase();
  const change = { status, note: note.slice(0, 300), updatedAt: sdk.serverTimestamp() };
  if (status === "published") change.publishedAt = sdk.serverTimestamp();
  await sdk.updateDoc(sdk.doc(db, "posts", id), change);
}

export async function adminEdit(id, { title, body }) {
  const { sdk, db } = await firebase();
  await sdk.updateDoc(sdk.doc(db, "posts", id), { title: title.trim(), body: body.trim(), updatedAt: sdk.serverTimestamp() });
}

export async function saveKai(s) {
  const { sdk, db } = await firebase();
  const data = { tips: s.tips, greeting: s.greeting, announcement: s.announcement, buddy: !!s.buddy, updatedAt: sdk.serverTimestamp(), updatedBy: me().name };
  await sdk.setDoc(sdk.doc(db, "settings", "kai"), data);
  try { localStorage.setItem(KAI_CACHE, JSON.stringify({ at: Date.now(), data: { ...KAI_DEFAULTS, ...s } })); } catch {}
}

// ----- super admin -----
export async function listUsers() {
  const { sdk, db } = await firebase();
  const snap = await sdk.getDocs(sdk.collection(db, "users"));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data(), createdAt: ms(d.data().createdAt) })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Change someone's role. Taking teacher status away also removes their photo and public teacher card.
export async function setRole(uid, role, extra = {}) {
  const { sdk, db } = await firebase();
  const change = { role, ...extra };
  if (role === "user") change.photo = "";
  await sdk.updateDoc(sdk.doc(db, "users", uid), change);
  if (role === "user") await sdk.deleteDoc(sdk.doc(db, "teachers", uid)).catch(() => {});
}
// Turn down a teacher request (the school name is cleared, so it leaves the list)
export async function declineTeacher(uid) {
  const { sdk, db } = await firebase();
  await sdk.updateDoc(sdk.doc(db, "users", uid), { school: "" });
}
