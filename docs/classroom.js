// Classroom mode. A teacher starts a class and shares its 6-letter code; students sign in and join with it.
// The teacher sees each student's username and picture, lessons passed, XP and when they were last active, nothing more.
// Firestore: classes/{code} (name, teacher), classes/{code}/members/{uid} (what the teacher sees), and
// users/{uid}/classes/{code} (each student's own list, so their progress reaches every class they're in).
import * as A from "./account.js";
import { signInCard } from "./community-ui.js";
import { onCloudSave, summary } from "./cloud.js";
import { progress, passed } from "./store.js";
import { lessons } from "./content.js";
import { teacherMail } from "./visuals.js";
import { avatar } from "./community-ui.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to mix up
export const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
export const cleanCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join("");
const nameOf = (st) => (st.profile?.name || "Learner").slice(0, 80);
const fail = (e) => (e?.code === "permission-denied" ? "You don't have permission to do that." : e?.code === "unavailable" || !navigator.onLine ? "You seem to be offline. Try again when you're connected." : "Something went wrong. Please try again.");

// ---------- data ----------
async function fs() { return A.firebase(); }

export async function createClass(name) {
  const { sdk, db } = await fs(), st = A.current();
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    try {
      await sdk.setDoc(sdk.doc(db, "classes", code), { name, teacherUid: st.user.uid, teacherName: nameOf(st), createdAt: sdk.serverTimestamp() });
      return code;
    } catch (e) {
      if (e?.code !== "permission-denied") throw e; // that code is taken: try another
    }
  }
  throw new Error("No free class code");
}

export async function getClass(code) {
  const { sdk, db } = await fs();
  const snap = await sdk.getDoc(sdk.doc(db, "classes", code));
  return snap.exists() ? { code, ...snap.data() } : null;
}

export async function myTeaching() {
  const { sdk, db } = await fs();
  const q = sdk.query(sdk.collection(db, "classes"), sdk.where("teacherUid", "==", A.current().user.uid));
  return (await sdk.getDocs(q)).docs.map((d) => ({ code: d.id, ...d.data() }));
}

// Lesson by lesson, as 0s and 1s in course order (what verified teachers see)
export const doneOf = (p) => lessons.map((l) => (passed(p, l.id) ? "1" : "0")).join("");

// A verified teacher's public card, or null
export async function getTeacher(uid) {
  const { sdk, db } = await fs();
  const snap = await sdk.getDoc(sdk.doc(db, "teachers", uid));
  return snap.exists() ? snap.data() : null;
}

// A verified teacher's announcement for a class (empty to remove it)
export async function setNote(code, note) {
  const { sdk, db } = await fs();
  await sdk.updateDoc(sdk.doc(db, "classes", code), { note, teacherName: nameOf(A.current()) });
}

export async function myClasses() {
  const { sdk, db } = await fs();
  return (await sdk.getDocs(sdk.collection(db, "users", A.current().user.uid, "classes"))).docs.map((d) => ({ code: d.id, ...d.data() }));
}

export async function joinClass(code) {
  const { sdk, db } = await fs(), st = A.current(), uid = st.user.uid;
  const c = await getClass(code);
  if (!c) return null;
  const s = summary(progress.get());
  const ref = sdk.doc(db, "classes", code, "members", uid);
  const there = await sdk.getDoc(ref).then((x) => x.exists()).catch(() => false);
  if (!there) await sdk.setDoc(ref, { name: nameOf(st), emoji: st.profile?.emoji || "", ...s, done: doneOf(progress.get()), joinedAt: sdk.serverTimestamp(), updatedAt: sdk.serverTimestamp() });
  await sdk.setDoc(sdk.doc(db, "users", uid, "classes", code), { name: c.name, teacherName: c.teacherName, joinedAt: sdk.serverTimestamp() });
  return c;
}

export async function leaveClass(code) {
  const { sdk, db } = await fs(), uid = A.current().user.uid;
  await sdk.deleteDoc(sdk.doc(db, "classes", code, "members", uid)).catch(() => {});
  await sdk.deleteDoc(sdk.doc(db, "users", uid, "classes", code));
}

export async function roster(code) {
  const { sdk, db } = await fs();
  return (await sdk.getDocs(sdk.collection(db, "classes", code, "members"))).docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function removeStudent(code, uid) {
  const { sdk, db } = await fs();
  await sdk.deleteDoc(sdk.doc(db, "classes", code, "members", uid));
}

export async function deleteClass(code) {
  const { sdk, db } = await fs();
  for (const m of await roster(code)) await sdk.deleteDoc(sdk.doc(db, "classes", code, "members", m.uid));
  await sdk.deleteDoc(sdk.doc(db, "classes", code));
}

// A student's progress reaches their classes a moment after it's saved to their account. If a teacher
// removed them (or deleted the class), the update fails and the class leaves their list.
let joined = null; // codes, for the signed-in student
A.onAccount((st) => { if (!st.user) joined = null; });
onCloudSave(async (s, uid) => {
  try {
    const { sdk, db } = await fs();
    joined ??= (await myClasses()).map((c) => c.code);
    const name = nameOf(A.current()), emoji = A.current().profile?.emoji || "";
    for (const code of joined) {
      try {
        await sdk.updateDoc(sdk.doc(db, "classes", code, "members", uid), { name, emoji, ...s, done: doneOf(progress.get()), updatedAt: sdk.serverTimestamp() });
      } catch (e) {
        if (e?.code === "not-found" || e?.code === "permission-denied") {
          await sdk.deleteDoc(sdk.doc(db, "users", uid, "classes", code)).catch(() => {});
          joined = joined.filter((c) => c !== code);
        }
      }
    }
  } catch (e) { console.warn("Class update skipped:", e?.code || e); }
});
const forget = () => { joined = null; };

// A spreadsheet of the class: one row per student, one column per lesson. Cells that could be read as a
// formula by a spreadsheet program are made plain text.
const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function downloadCsv(name, people) {
  const head = ["Student", "Lessons passed", "XP", "Last active", ...lessons.map((l, i) => `${i + 1}. ${l.title}`)];
  const rows = people.map((p) => [p.name, p.passed || 0, p.xp || 0, p.updatedAt ? new Date(ms(p.updatedAt)).toISOString().slice(0, 10) : "", ...lessons.map((l, i) => ((p.done || "")[i] === "1" ? "Passed" : ""))]);
  const csv = "\ufeff" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `${name.replace(/[^\w -]+/g, "").trim() || "class"} progress.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// ---------- screens ----------
const ago = (ui, t) => {
  if (!t) return "never";
  const s = (Date.now() - t) / 1000;
  return s < 90 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : s < 86400 * 14 ? `${Math.round(s / 86400)} days ago` : ui.fmtDate(new Date(t));
};
const ms = (v) => (v?.toMillis ? v.toMillis() : typeof v === "number" ? v : 0);
const PRIVACY = "Your teacher sees your username and picture, how many lessons you've passed, your XP and when you were last active. Nothing else.";

function gate(ui, title, lead) {
  const st = A.current();
  if (!A.enabled()) return void ui.view(`${ui.head(title, "Classes are coming soon. Check back shortly!", "", "Classroom")}`, title);
  if (!st.ready) return void ui.view(`${ui.head(title, "Loading...", "", "Classroom")}<p class="muted">One moment...</p>`, title);
  if (!st.user) return void ui.view(`${ui.head(title, lead, "", "Classroom")}${signInCard(ui, "Sign in to continue", "Students and teachers sign in to use classes. It's free.")}`, title);
  return st;
}

// #/class and #/class/join/CODE: join a class, see your classes, or start one as a teacher
export async function classPage(ui, preset = "") {
  const title = "Classes";
  const st = gate(ui, title, "Join your teacher's class, or start one for your students.");
  if (!st) return;
  ui.view(`${ui.head(title, "Join your teacher's class, or start one for your students.", "", "Classroom")}<p class="muted">Loading your classes...</p>`, title);
  let mine = [], teaching = [];
  try { [mine, teaching] = await Promise.all([myClasses(), myTeaching()]); } catch (e) {
    return void ui.view(`${ui.head(title, fail(e), "", "Classroom")}`, title);
  }
  // each class's teacher card and announcement (a verified teacher shows their photo and a badge)
  const extra = await Promise.all(mine.map(async (c) => {
    const cls = await getClass(c.code).catch(() => null);
    return { cls, t: cls ? await getTeacher(cls.teacherUid).catch(() => null) : null };
  }));
  const code = cleanCode(preset);
  ui.view(`${ui.head(title, "Join your teacher's class, or start one for your students.", "", "Classroom")}
    <div class="class-grid">
      <section class="card class-card">
        <h2>${ui.icon("users", 22)} Join a class</h2>
        <p>Type the 6-letter code your teacher gave you.</p>
        <form class="row class-join" id="join" novalidate>
          <label class="sr" for="code">Class code</label>
          <input class="input code-in" id="code" name="code" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234" value="${ui.esc(code)}">
          <button class="btn primary" type="submit">Join</button>
        </form>
        <p class="auth-msg" id="join-msg" role="alert" hidden></p>
        <p class="small muted">${PRIVACY} No code yet? <a href="${teacherMail()}">Tell your teacher about AI Skills Lab</a>.</p>
        ${mine.length ? `<h3>Your classes</h3><ul class="class-list">${mine.map((c, i) => {
          const { cls, t } = extra[i], teacher = cls?.teacherName || c.teacherName || "Teacher";
          return `<li class="${cls?.note ? "has-note" : ""}"><span class="cl-who">${avatar(ui, teacher, t?.emoji, "sm", t?.photo)}<span><b>${ui.esc(cls?.name || c.name)}</b><small>${ui.esc(teacher)}${t ? ` <span class="badge ok">Verified teacher</span>` : ""} · ${ui.esc(c.code)}</small></span></span><button class="btn small" type="button" data-leave="${ui.esc(c.code)}">Leave</button>${cls?.note ? `<p class="cl-note"><b>From your teacher:</b> ${ui.esc(cls.note)}</p>` : ""}</li>`;
        }).join("")}</ul>` : ""}
      </section>
      <section class="card class-card">
        <h2>${ui.icon("student", 22)} For teachers</h2>
        <p>Start a class, share the code, and see how your students are going: lessons passed, XP and when they were last active.</p>
        <form class="row class-new" id="new" novalidate>
          <label class="sr" for="cname">Class name</label>
          <input class="input" id="cname" name="name" maxlength="60" placeholder="e.g. Year 7 Digital Tech">
          <button class="btn primary" type="submit">Start a class</button>
        </form>
        <p class="auth-msg" id="new-msg" role="alert" hidden></p>
        ${teaching.length ? `<h3>Classes you teach</h3><ul class="class-list">${teaching.sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).map((c) => `<li><span><b>${ui.esc(c.name)}</b><small>Code ${ui.esc(c.code)}</small></span><a class="btn small" href="#/class/${ui.esc(c.code)}">Open</a></li>`).join("")}</ul>` : ""}
        <p class="small muted">Classes work best with the free <a href="#/teach">teacher pack</a>: a worksheet and slides for every lesson.</p>
      </section>
    </div>`, title);
  const say = (id, text, bad = true) => { const m = ui.$(id); m.textContent = text; m.classList.toggle("ok", !bad); m.hidden = false; };
  ui.$("#code").oninput = (e) => { e.target.value = cleanCode(e.target.value); };
  ui.$("#join").onsubmit = async (e) => {
    e.preventDefault();
    const c = cleanCode(ui.$("#code").value), btn = e.target.querySelector("button");
    if (!CODE.test(c)) return say("#join-msg", "Class codes have 6 letters and numbers, like ABC234.");
    btn.disabled = true;
    try {
      const cls = await joinClass(c);
      if (!cls) { btn.disabled = false; return say("#join-msg", "We couldn't find that class. Check the code with your teacher."); }
      forget();
      ui.notify("You've joined the class", `${cls.name}, with ${cls.teacherName || "your teacher"}.`);
      classPage(ui);
    } catch (err) { btn.disabled = false; say("#join-msg", fail(err)); }
  };
  ui.$("#new").onsubmit = async (e) => {
    e.preventDefault();
    const name = ui.$("#cname").value.trim().replace(/\s+/g, " "), btn = e.target.querySelector("button");
    if (name.length < 2) return say("#new-msg", "Give your class a name, like Year 7 Digital Tech.");
    if (A.needsConfirm()) return say("#new-msg", "Please confirm your email first (we sent you a link), then start your class.");
    btn.disabled = true;
    try { location.hash = `#/class/${await createClass(name)}`; } catch (err) { btn.disabled = false; say("#new-msg", fail(err)); }
  };
  document.querySelectorAll("[data-leave]").forEach((b) => (b.onclick = async () => {
    if (!confirm("Leave this class? Your teacher will no longer see your progress.")) return;
    b.disabled = true;
    try { await leaveClass(b.dataset.leave); forget(); ui.notify("You left the class", "Your teacher can no longer see your progress."); classPage(ui); }
    catch (err) { b.disabled = false; ui.notify("Couldn't leave", fail(err), "alert", "info"); }
  }));
}

// #/class/CODE: the teacher's roster
export async function teacherPage(ui, code) {
  code = cleanCode(code);
  const title = "Your class";
  const st = gate(ui, title, "Sign in to see your class.");
  if (!st) return;
  ui.view(`${ui.head(title, "Loading...", "", "Classroom")}<p class="muted">One moment...</p>`, title);
  let cls, people;
  try {
    cls = await getClass(code);
    if (!cls || cls.teacherUid !== st.user.uid) return void ui.view(`${ui.head(title, "Only the teacher who started this class can see it.", "", "Classroom")}<a class="btn" href="#/class">Classes</a>`, title);
    people = await roster(code);
  } catch (e) { return void ui.view(`${ui.head(title, fail(e), "", "Classroom")}`, title); }
  people.sort((a, b) => (b.passed || 0) - (a.passed || 0) || String(a.name || "").localeCompare(String(b.name || "")));
  const total = lessons.length, avg = people.length ? Math.round(people.reduce((n, p) => n + (p.passed || 0), 0) / people.length) : 0;
  const link = `${location.origin}${location.pathname}#/class/join/${code}`;
  const pro = A.isTeacher(); // verified teachers: lesson-by-lesson progress, a spreadsheet and announcements
  const lessonStrip = (d = "") => `<span class="lgrid" role="img" aria-label="${ui.esc(lessons.filter((l, i) => d[i] === "1").map((l) => l.title).join(", ") || "No lessons passed yet")}">${lessons.map((l, i) => `<i class="${d[i] === "1" ? "on" : ""}" title="${ui.esc(`${i + 1}. ${l.title}`)}"></i>`).join("")}</span>`;
  ui.view(`${ui.head(cls.name, `${people.length} student${people.length === 1 ? "" : "s"}${people.length ? ` · on average ${avg} of ${total} lessons passed` : ""}`, "", "Classroom")}
    <section class="card class-share">
      <div><p class="small muted">Class code</p><p class="class-code">${ui.esc(code)}</p></div>
      <div class="class-how"><p>Students sign in (Google or email), open <b>Classes</b> from their account menu and type the code. Or send them this link:</p>
        <div class="row"><input class="input" id="jlink" readonly value="${ui.esc(link)}" aria-label="Join link"><button class="btn small" type="button" id="copy">Copy link</button></div></div>
    </section>
    ${pro ? `<section class="card class-note">
      <h2>Announcement</h2>
      <p class="small muted">Your students see this in their Classes page. Keep it short, and don't include personal details.</p>
      <textarea class="input" id="note" maxlength="280" rows="2" placeholder="e.g. Finish lesson 4 before Friday's class.">${ui.esc(cls.note || "")}</textarea>
      <div class="row"><button class="btn small primary" type="button" id="note-save">Save announcement</button>${cls.note ? `<button class="btn small ghost" type="button" id="note-clear">Remove it</button>` : ""}<button class="btn small" type="button" id="csv"${people.length ? "" : " disabled"}>${ui.icon("download", 16)} Download progress (CSV)</button></div>
    </section>` : `<aside class="callout"><strong>Teacher tools</strong><p>Verified teachers also see each student's progress lesson by lesson, can download it as a spreadsheet, and can post announcements for the class. <a href="#/account">Ask to be verified on Your account.</a></p></aside>`}
    ${people.length ? `<div class="table-wrap"><table class="roster">
      <thead><tr><th scope="col">Student</th><th scope="col">Lessons passed</th>${pro ? `<th scope="col">Lesson by lesson</th>` : ""}<th scope="col">XP</th><th scope="col">Last active</th><th scope="col"><span class="sr">Remove</span></th></tr></thead>
      <tbody>${people.map((p) => `<tr>
        <th scope="row">${p.emoji ? `<span class="r-emo" aria-hidden="true">${ui.esc(p.emoji)}</span> ` : ""}${ui.esc(p.name)}</th>
        <td><span class="rbar"><i style="width:${Math.round(((p.passed || 0) / total) * 100)}%"></i></span> ${p.passed || 0} / ${total}</td>
        ${pro ? `<td>${lessonStrip(p.done)}</td>` : ""}
        <td>${(p.xp || 0).toLocaleString("en-AU")}</td>
        <td>${ago(ui, ms(p.updatedAt))}</td>
        <td><button class="btn small ghost" type="button" data-remove="${ui.esc(p.uid)}" data-name="${ui.esc(p.name)}">Remove</button></td>
      </tr>`).join("")}</tbody></table></div>` : `<p class="muted">No students yet. Share the code to get started.</p>`}
    <div class="row class-tools"><button class="btn" type="button" id="refresh">${ui.icon("clock", 16)} Refresh</button><a class="btn" href="#/class">All classes</a><button class="btn ghost" type="button" id="del">Delete class</button></div>
    <p class="small muted">Students see this: "${PRIVACY}"</p>`, cls.name);
  ui.$("#copy").onclick = async () => { try { await navigator.clipboard.writeText(link); ui.notify("Link copied", "Send it to your students."); } catch { ui.$("#jlink").select(); } };
  ui.$("#refresh").onclick = () => teacherPage(ui, code);
  if (pro) {
    const save = async (note) => {
      try { await setNote(code, note); ui.notify(note ? "Announcement saved" : "Announcement removed", note ? "Your students will see it in Classes." : ""); teacherPage(ui, code); }
      catch (e) { ui.notify("Couldn't save it", fail(e), "alert", "info"); }
    };
    ui.$("#note-save").onclick = () => {
      const note = ui.$("#note").value.trim().replace(/\s+/g, " ");
      if (ui.findSensitive(note).length) return ui.notify("Please remove personal details", "Announcements are seen by the whole class.", "alert", "info");
      save(note);
    };
    ui.$("#note-clear")?.addEventListener("click", () => save(""));
    ui.$("#csv").onclick = () => downloadCsv(cls.name, people);
  }
  ui.$("#del").onclick = async () => {
    if (!confirm(`Delete "${cls.name}"? Students will be removed from it. Their own progress stays with them.`)) return;
    try { await deleteClass(code); ui.notify("Class deleted", cls.name); location.hash = "#/class"; } catch (e) { ui.notify("Couldn't delete", fail(e), "alert", "info"); }
  };
  document.querySelectorAll("[data-remove]").forEach((b) => (b.onclick = async () => {
    if (!confirm(`Remove ${b.dataset.name} from this class?`)) return;
    b.disabled = true;
    try { await removeStudent(code, b.dataset.remove); teacherPage(ui, code); } catch (e) { b.disabled = false; ui.notify("Couldn't remove", fail(e), "alert", "info"); }
  }));
}
