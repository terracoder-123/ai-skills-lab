// Checks firestore.rules on the Firestore emulator, with plain HTTP calls and made-up sign-in tokens.
// Run (needs Java and firebase-tools):  firebase emulators:exec --only firestore --project demo-asl "node test-rules.mjs"
import assert from "node:assert/strict";

const P = "demo-asl";
const HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const BASE = `http://${HOST}/v1/projects/${P}/databases/(default)/documents`;
const NAME = `projects/${P}/databases/(default)/documents`;

// An unsigned ID token for a made-up Google account (the emulator doesn't check signatures)
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const UNCONFIRMED = new Set(["eve"]); // email accounts that haven't clicked their confirmation link
const token = (uid) => {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "none", typ: "JWT" })}.${b64({ iss: `https://securetoken.google.com/${P}`, aud: P, auth_time: now, user_id: uid, sub: uid, iat: now, exp: now + 3600, email: `${uid}@example.com`, email_verified: !UNCONFIRMED.has(uid), firebase: { identities: {}, sign_in_provider: UNCONFIRMED.has(uid) ? "password" : "google.com" } })}.`;
};
const auth = (who) => (who === "owner" ? { Authorization: "Bearer owner" } : who ? { Authorization: `Bearer ${token(who)}` } : {});

const toFs = (v) => {
  if (v === null) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toFs(x)])) } };
};
const NOW = Symbol("server time");

// Writes through :commit, so server timestamps and preconditions work like the SDK. commit() sends several
// at once, like a transaction: [{ path, data, update }, { delete: path }]
function toWrite({ path, data, update = false, merge = null, any = false, delete: gone }) {
  if (gone) return { delete: `${NAME}/${gone}` };
  const fields = {}, transforms = [];
  for (const [k, v] of Object.entries(data)) v === NOW ? transforms.push({ fieldPath: k, setToServerValue: "REQUEST_TIME" }) : (fields[k] = toFs(v));
  const w = { update: { name: `${NAME}/${path}`, fields }, updateTransforms: transforms };
  if (update) { w.currentDocument = { exists: true }; w.updateMask = { fieldPaths: (merge || Object.keys(data)).filter((k) => data[k] !== NOW) }; }
  else if (!any) w.currentDocument = { exists: false }; // any: write whether or not it exists (an overwrite)
  return w;
}
async function commit(who, ops) {
  const r = await fetch(`${BASE}:commit`, { method: "POST", headers: { "Content-Type": "application/json", ...auth(who) }, body: JSON.stringify({ writes: ops.map(toWrite) }) });
  return r.status;
}
const write = (who, path, data, opts = {}) => commit(who, [{ path, data, ...opts }]);
const get = async (who, path) => (await fetch(`${BASE}/${path}`, { headers: auth(who) })).status;
const del = async (who, path) => (await fetch(`${BASE}/${path}`, { method: "DELETE", headers: auth(who) })).status;
const list = async (who, collection, filter) => {
  // sub-collections are queried from their parent document: classes/ABC234/members
  const parts = collection.split("/"), id = parts.pop(), parent = parts.length ? "/" + parts.join("/") : "";
  const q = { from: [{ collectionId: id }] };
  if (filter) q.where = { fieldFilter: { field: { fieldPath: filter[0] }, op: "EQUAL", value: toFs(filter[1]) } };
  return (await fetch(`${BASE}${parent}:runQuery`, { method: "POST", headers: { "Content-Type": "application/json", ...auth(who) }, body: JSON.stringify({ structuredQuery: q }) })).status;
};
const bump = async (who, path) => (await fetch(`${BASE}:commit`, { method: "POST", headers: { "Content-Type": "application/json", ...auth(who) },
  body: JSON.stringify({ writes: [{ transform: { document: `${NAME}/${path}`, fieldTransforms: [{ fieldPath: "n", increment: { integerValue: "1" } }] } }] }) })).status;
const reset = () => fetch(`http://${HOST}/emulator/v1/projects/${P}/databases/(default)/documents`, { method: "DELETE" });

const ok = (s, what) => assert.equal(s, 200, `${what}: expected allowed, got ${s}`);
const no = (s, what) => assert.equal(s, 403, `${what}: expected denied, got ${s}`);
let n = 0;
async function test(name, fn) { await reset(); await fn(); n++; console.log("  ok -", name); }

const body = "This is a post about checking AI answers before trusting them. It is long enough to pass the rules.";
const post = (uid, extra = {}) => ({ title: "Check before you trust", body, authorUid: uid, authorName: uid, authorPhoto: "", status: "pending", official: false, createdAt: NOW, updatedAt: NOW, ...extra });
// everyone starts with a username that matches their uid (and its claim), like a profile after sign-up
async function seed() {
  for (const [uid, role] of [["sam", "user"], ["ana", "user"], ["mod", "admin"], ["boss", "super"]]) {
    ok(await write("owner", `users/${uid}`, { name: uid, username: uid, photo: "", role, createdAt: NOW }), "seed " + uid);
    ok(await write("owner", `usernames/${uid}`, { uid }), "claim " + uid);
  }
}
const JPEG = "data:image/jpeg;base64," + "A".repeat(4000) + "==";

console.log("firestore.rules");

await test("people create their own profile, as a user only", async () => {
  ok(await write("sam", "users/sam", { name: "Learner", photo: "", role: "user", createdAt: NOW }), "own profile, named Learner until they choose a username");
  no(await write("lea", "users/lea", { name: "Lea Smith", photo: "", role: "user", createdAt: NOW }), "a real name from Google isn't kept");
  no(await write("max", "users/max", { name: "Learner", photo: "https://example.com/me.jpg", role: "user", createdAt: NOW }), "nor a Google photo");
  no(await write("ana", "users/ana", { name: "Learner", photo: "", role: "admin", createdAt: NOW }), "profile as admin");
  no(await write("ana", "users/sam2", { name: "Ana", photo: "", role: "user", createdAt: NOW }), "someone else's profile");
  no(await write(null, "users/x", { name: "X", photo: "", role: "user", createdAt: NOW }), "signed out");
});

await test("usernames are unique, claimed with the profile, and only their owner lets them go", async () => {
  for (const uid of ["sam", "ana"]) ok(await write("owner", `users/${uid}`, { name: "Learner", photo: "", role: "user", createdAt: NOW }), "seed " + uid);
  const claim = (who, key, name, emoji = "\u{1F98A}") => commit(who, [
    { path: `usernames/${key}`, data: { uid: who } },
    { path: `users/${who}`, data: { name, username: key, emoji, photo: "" }, update: true },
  ]);
  ok(await claim("sam", "sam_k", "Sam_K"), "claim a username together with the profile");
  no(await commit("ana", [{ path: "usernames/sam_k", data: { uid: "ana" }, any: true }, { path: "users/ana", data: { name: "SAM_K", username: "sam_k", emoji: "", photo: "" }, update: true }]), "taking over someone else's username");
  no(await write("ana", "usernames/ana_b", { uid: "ana" }), "a claim on its own, without the profile");
  no(await commit("ana", [{ path: "usernames/ana_b", data: { uid: "sam" } }, { path: "users/ana", data: { name: "ana_b", username: "ana_b", emoji: "", photo: "" }, update: true }]), "a claim in someone else's name");
  no(await claim("ana", "ana-b", "ana-b"), "only letters, numbers and underscores");
  no(await claim("ana", "ab", "ab"), "at least 3 characters");
  no(await claim("ana", "ana_b", "Someone"), "the display name is the username");
  no(await write("ana", "users/ana", { name: "sam_k", username: "sam_k" }, { update: true }), "taking a username without claiming it");
  no(await write("ana", "users/ana", { role: "admin" }, { update: true }), "and still no promoting yourself");
  ok(await write("sam", "users/sam", { emoji: "\u{1F428}" }, { update: true }), "change only the picture");
  no(await write("sam", "users/sam", { emoji: "x".repeat(40) }, { update: true }), "a picture is a short emoji");
  ok(await commit("sam", [{ path: "usernames/sammy", data: { uid: "sam" } }, { delete: "usernames/sam_k" }, { path: "users/sam", data: { name: "Sammy", username: "sammy" }, update: true }]), "change username, letting the old one go");
  ok(await claim("ana", "sam_k", "Sam_K"), "a username that was let go is free again");
  no(await del("ana", "usernames/sammy"), "letting go of someone else's username");
  ok(await get(null, "usernames/sammy"), "anyone can check whether a username is taken");
  no(await list(null, "usernames"), "but not list them all");
  ok(await write("sam", "posts/p1", post("sam", { authorName: "Sammy", authorEmoji: "\u{1F428}" })), "posts carry the author's picture");
});

await test("verified teachers: asked for, approved by an admin, with a photo and class announcements", async () => {
  await seed();
  ok(await write("sam", "users/sam", { school: "Example High School" }, { update: true }), "a user asks to be a verified teacher");
  no(await write("sam", "users/sam", { role: "teacher" }, { update: true }), "but can't verify themselves");
  no(await write("sam", "users/sam", { photo: JPEG }, { update: true }), "only verified teachers add a photo");
  no(await write("ana", "users/sam", { role: "teacher" }, { update: true }), "an ordinary user can't verify anyone");
  ok(await write("mod", "users/sam", { role: "teacher" }, { update: true }), "an admin verifies the teacher");
  no(await write("mod", "users/ana", { role: "admin" }, { update: true }), "admins can't make admins");
  ok(await write("sam", "users/sam", { photo: JPEG }, { update: true }), "a verified teacher adds a photo");
  no(await write("sam", "users/sam", { photo: "https://example.com/me.jpg" }, { update: true }), "photos are stored, not links");
  no(await write("sam", "users/sam", { photo: "data:image/jpeg;base64," + "A".repeat(70000) }, { update: true }), "and small");
  ok(await write("sam", "teachers/sam", { name: "sam", emoji: "", photo: JPEG, school: "Example High School" }), "their public teacher card");
  no(await write("ana", "teachers/ana", { name: "ana", emoji: "", photo: "", school: "" }), "only verified teachers have one");
  no(await write("sam", "teachers/sam", { name: "Principal", emoji: "", photo: "", school: "" }, { update: true, merge: ["name"] }), "the card uses their own name");
  ok(await get("ana", "teachers/sam"), "students can see a teacher's card");
  no(await get(null, "teachers/sam"), "but not signed out");
  ok(await write("sam", "classes/ABC234", { name: "Year 7", teacherUid: "sam", teacherName: "sam", createdAt: NOW }), "the teacher starts a class");
  ok(await write("sam", "classes/ABC234", { note: "Quiz on Friday: lesson 4" }, { update: true }), "and posts an announcement");
  no(await write("sam", "classes/ABC234", { note: "x".repeat(300) }, { update: true }), "announcements are short");
  ok(await write("mod", "users/sam", { role: "user", photo: "" }, { update: true }), "an admin can undo it, and the photo goes too");
  no(await write("mod", "users/sam", { role: "teacher", photo: JPEG }, { update: true }), "admins can't set someone's photo");
});

await test("nobody can promote themselves; only a super admin manages admins", async () => {
  await seed();
  no(await write("sam", "users/sam", { role: "admin" }, { update: true }), "user promotes self");
  no(await write("mod", "users/mod", { role: "super" }, { update: true }), "admin promotes self");
  no(await write("mod", "users/sam", { role: "admin" }, { update: true }), "admin promotes someone");
  no(await write("sam", "users/sam", { name: "Samira" }, { update: true }), "a name that isn't your username");
  ok(await write("sam", "users/sam", { name: "Sam" }, { update: true }), "your username in other capitals is fine");
  ok(await write("boss", "users/sam", { role: "admin" }, { update: true }), "super makes an admin");
  ok(await write("boss", "users/sam", { role: "user" }, { update: true }), "super removes an admin");
  no(await write("boss", "users/boss", { role: "user" }, { update: true }), "super changes own role");
  no(await write("boss", "users/ana", { role: "super" }, { update: true }), "super makes another super");
  ok(await list("boss", "users"), "super lists users");
  ok(await list("mod", "users"), "admin lists users");
  no(await list("sam", "users"), "user lists users");
  no(await get("sam", "users/ana"), "user reads another profile");
});

await test("posts from users wait for review; only admins publish", async () => {
  await seed();
  ok(await write("sam", "posts/p1", post("sam")), "user submits a post");
  no(await write("sam", "posts/p2", post("sam", { status: "published" })), "user publishes directly");
  no(await write("sam", "posts/p3", post("ana")), "post as someone else");
  no(await write("sam", "posts/p4", post("sam", { official: true })), "user marks post official");
  no(await write("sam", "posts/p5", post("sam", { body: "too short" })), "body too short");
  no(await write("sam", "posts/p6", post("sam", { title: "x".repeat(121) })), "title too long");
  no(await write("sam", "posts/p7", post("sam", { sneaky: true })), "extra field");
  no(await write(null, "posts/p8", post("sam")), "signed out");
  ok(await write("mod", "posts/o1", post("mod", { status: "published", official: true, publishedAt: NOW })), "admin publishes an official post");
});

await test("who can read which posts", async () => {
  await seed();
  ok(await write("sam", "posts/p1", post("sam")), "pending post");
  ok(await write("owner", "posts/p2", post("ana", { status: "published", publishedAt: NOW })), "published post");
  ok(await get(null, "posts/p2"), "anyone reads a published post");
  no(await get(null, "posts/p1"), "anyone reads a pending post");
  no(await get("ana", "posts/p1"), "another user reads a pending post");
  ok(await get("sam", "posts/p1"), "author reads own pending post");
  ok(await get("mod", "posts/p1"), "admin reads a pending post");
  ok(await list(null, "posts", ["status", "published"]), "anyone lists published posts");
  no(await list(null, "posts"), "anyone lists every post");
  no(await list(null, "posts", ["status", "pending"]), "anyone lists pending posts");
  ok(await list("sam", "posts", ["authorUid", "sam"]), "author lists own posts");
  ok(await list("mod", "posts", ["status", "pending"]), "admin lists the review queue");
});

await test("editing and deleting posts", async () => {
  await seed();
  ok(await write("sam", "posts/p1", post("sam")), "pending post");
  ok(await write("sam", "posts/p1", { title: "Check it twice", status: "pending", updatedAt: NOW }, { update: true }), "author edits pending post");
  no(await write("sam", "posts/p1", { status: "published" }, { update: true }), "author publishes own post");
  no(await write("ana", "posts/p1", { title: "Hacked title" }, { update: true }), "someone else edits it");
  ok(await write("mod", "posts/p1", { status: "published", publishedAt: NOW, updatedAt: NOW }, { update: true }), "admin approves");
  no(await write("sam", "posts/p1", { title: "Changed after approval", status: "pending", updatedAt: NOW }, { update: true }), "author edits after publishing");
  no(await write("mod", "posts/p1", { authorUid: "mod" }, { update: true }), "admin steals authorship");
  ok(await write("mod", "posts/p1", { status: "rejected", note: "Please remove the phone number.", updatedAt: NOW }, { update: true }), "admin rejects with a note");
  ok(await write("sam", "posts/p1", { body: body + " Fixed.", status: "pending", note: "", updatedAt: NOW }, { update: true }), "author fixes and resubmits");
  no(await del("ana", "posts/p1"), "someone else deletes it");
  ok(await del("sam", "posts/p1"), "author deletes own post");
  ok(await write("sam", "posts/p2", post("sam")), "another post");
  ok(await del("mod", "posts/p2"), "admin deletes any post");
});

await test("only admins control Kai; everyone can read his settings", async () => {
  await seed();
  const kai = { tips: ["Check before you trust!"], greeting: "Hi, I'm Kai!", announcement: "New lesson this week.", buddy: true, updatedAt: NOW, updatedBy: "mod" };
  no(await write("sam", "settings/kai", kai), "user changes Kai");
  no(await write(null, "settings/kai", kai), "signed out changes Kai");
  ok(await write("mod", "settings/kai", kai), "admin changes Kai");
  ok(await get(null, "settings/kai"), "anyone reads Kai's settings");
  no(await write("mod", "settings/kai", { ...kai, tips: Array(13).fill("Too many lines") }, { update: true }), "too many lines");
  no(await write("mod", "settings/kai", { ...kai, buddy: "yes" }, { update: true }), "wrong type");
  no(await write("mod", "settings/other", kai), "a different settings document");
});

await test("email accounts confirm their address before posting", async () => {
  await seed();
  ok(await write("eve", "users/eve", { name: "Learner", photo: "", role: "user", createdAt: NOW }), "an unconfirmed account still gets a profile");
  no(await write("eve", "posts/e1", post("eve")), "can't post before confirming");
  ok(await write("sam", "posts/s9", post("sam")), "a confirmed account can post");
});

await test("saved progress belongs to its owner only", async () => {
  await seed();
  const mine = { data: JSON.stringify({ "what-is-ai": { best: 3, total: 3 } }), passed: 1, xp: 40, updatedAt: NOW };
  ok(await write("sam", "progress/sam", mine), "save your own progress");
  ok(await get("sam", "progress/sam"), "read your own progress");
  no(await get("ana", "progress/sam"), "someone else can't read it");
  no(await get("mod", "progress/sam"), "admins can't read it either");
  no(await write("ana", "progress/sam", mine, { update: true }), "someone else can't change it");
  no(await write("ana", "progress/ana", { ...mine, secret: "x" }), "only the known fields");
  no(await write("ana", "progress/ana", { ...mine, passed: "lots" }), "the summary must be numbers");
  no(await get(null, "progress/sam"), "signed out, no access");
});

await test("classes: teachers start them, students join, only the teacher sees the roster", async () => {
  await seed();
  ok(await write("owner", "users/eve", { name: "eve", username: "eve", photo: "", role: "user", createdAt: NOW }), "seed eve");
  const cls = { name: "Year 7 Digital Tech", teacherUid: "sam", teacherName: "sam", createdAt: NOW };
  no(await write("sam", "classes/DEF234", { ...cls, teacherName: "Principal Smith" }), "a class in a name that isn't yours");
  ok(await write("sam", "classes/ABC234", cls), "a confirmed teacher starts a class");
  no(await write("eve", "classes/XYZ234", { ...cls, teacherUid: "eve" }), "an unconfirmed account can't start one");
  no(await write("ana", "classes/QWE234", cls), "you can't start a class in someone else's name");
  no(await write("sam", "classes/abc", { ...cls }), "codes are 6 capital letters and numbers");
  ok(await get("ana", "classes/ABC234"), "anyone signed in with the code can look it up");
  no(await get(null, "classes/ABC234"), "but not signed out");
  ok(await list("sam", "classes", ["teacherUid", "sam"]), "a teacher lists their classes");
  no(await list("ana", "classes", ["teacherUid", "sam"]), "nobody lists someone else's classes");
  const me = { name: "ana", passed: 2, xp: 120, done: "11" + "0".repeat(22), joinedAt: NOW, updatedAt: NOW };
  no(await write("ana", "classes/ABC234/members/ana", { ...me, name: "Teacher_Sam" }), "a student can't join under another name");
  no(await write("ana", "classes/ABC234/members/ana", { ...me, done: "<b>" }), "lesson progress is just 0s and 1s");
  ok(await write("ana", "classes/ABC234/members/ana", me), "a student joins");
  no(await write("ana", "classes/ABC234/members/mod", { ...me, name: "Mod" }), "nobody joins as someone else");
  no(await write("ana", "classes/NOPE22/members/ana", me), "you can't join a class that doesn't exist");
  ok(await list("sam", "classes/ABC234/members"), "the teacher sees the roster");
  no(await list("ana", "classes/ABC234/members"), "students don't see the roster");
  ok(await get("ana", "classes/ABC234/members/ana"), "a student sees their own entry");
  no(await get("mod", "classes/ABC234/members/ana"), "other people (even admins) don't");
  ok(await write("ana", "classes/ABC234/members/ana", { passed: 5, xp: 300, updatedAt: NOW }, { update: true }), "a student's progress updates");
  no(await write("ana", "classes/ABC234/members/ana", { joinedAt: NOW, updatedAt: NOW }, { update: true }), "but only the summary fields");
  ok(await write("ana", "users/ana/classes/ABC234", { name: "Year 7 Digital Tech", teacherName: "sam", joinedAt: NOW }), "students keep their own list of classes");
  no(await write("ana", "users/ana/classes/ZZZ234", { name: "Fake class", teacherName: "Someone", joinedAt: NOW }), "copied from a real class");
  ok(await write("sam", "classes/ABC234", { name: "Year 7 Digital Tech B" }, { update: true }), "the teacher renames the class");
  no(await write("sam", "classes/ABC234", { note: "Bring your laptops" }, { update: true }), "only verified teachers post announcements");
  no(await get("sam", "users/ana/classes/ABC234"), "which nobody else reads");
  ok(await del("sam", "classes/ABC234/members/ana"), "the teacher can remove a student");
  no(await write("ana", "classes/ABC234/members/ana", { passed: 6, xp: 310, updatedAt: NOW }, { update: true }), "a removed student can't sneak their progress back");
  no(await del("ana", "classes/ABC234"), "only the teacher deletes the class");
  ok(await del("sam", "classes/ABC234"), "the teacher deletes the class");
});

await test("certificates: public to check, only issued after every lesson", async () => {
  await seed();
  ok(await write("owner", "users/eve", { name: "Eve", photo: "", role: "user", createdAt: NOW }), "seed eve");
  const done = { data: "{}", passed: 24, xp: 2000, updatedAt: NOW };
  ok(await write("sam", "progress/sam", done), "sam passed every lesson");
  ok(await write("ana", "progress/ana", { ...done, passed: 10 }), "ana passed 10");
  ok(await write("eve", "progress/eve", done), "eve passed every lesson");
  const cert = { name: "Sam Lee", passed: 24, issuedAt: NOW };
  ok(await write("sam", "certificates/sam", cert), "a learner who passed everything gets a certificate");
  ok(await get(null, "certificates/sam"), "anyone can check it, even signed out");
  no(await write("ana", "certificates/ana", cert), "not before passing every lesson");
  no(await write("eve", "certificates/eve", cert), "email accounts confirm their address first");
  no(await write("ana", "certificates/sam", cert, { update: true }), "nobody issues someone else's");
  no(await write("sam", "certificates/sam", { ...cert, passed: 99, extra: 1 }, { update: true }), "only the known fields");
});

await test("visitor counts only go up by one, and only admins read them", async () => {
  await seed();
  ok(await bump(null, "stats/2026-11-30/c/view:home"), "a visit is counted without signing in");
  ok(await bump(null, "stats/2026-11-30/c/view:home"), "and counted again");
  no(await write(null, "stats/2026-11-30/c/view:home", { n: 50 }, { update: true }), "a count can't jump");
  no(await write(null, "stats/2026-11-30/c/view:learn", { n: 7 }), "a new count starts at 1");
  no(await bump(null, "stats/2026-11-30/c/Not A Key!"), "keys are simple names");
  no(await bump(null, "stats/yesterday/c/view:home"), "days are dates");
  no(await get(null, "stats/2026-11-30/c/view:home"), "visitors can't read the numbers");
  no(await get("sam", "stats/2026-11-30/c/view:home"), "nor can users");
  ok(await get("mod", "stats/2026-11-30/c/view:home"), "admins can");
});

await test("people can delete their own account data", async () => {
  await seed();
  ok(await write("ana", "progress/ana", { data: "{}", passed: 0, xp: 0, updatedAt: NOW }), "ana has progress");
  ok(await del("ana", "progress/ana"), "she deletes her progress");
  ok(await del("ana", "users/ana"), "and her profile");
  no(await del("ana", "users/sam"), "but not anyone else's");
  no(await del("boss", "users/boss"), "a super admin can't delete their own profile (someone must stay in charge)");
});

console.log(`all ${n} rule groups passed`);
