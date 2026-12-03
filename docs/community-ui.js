// Screens for signing in, community blog posts and the admin panel. app.js passes in its page helpers
// as `ui` ({ view, head, md, esc, icon, notify, $, findSensitive, fmtDate, reduced }).
import * as A from "./account.js";
import * as C from "./community.js";
import { readStats, count } from "./stats.js";
import { deleteEverything } from "./cloud.js";
import { lessons } from "./content.js";
import { avatarPicker, avatarArt, avatarId, wirePictures, DEFAULT_PICTURE, usernameField, checkUsername, passwordProblem, safeBack, photoFromFile, isPhoto } from "./profile.js";

const STATUS = { pending: ["Waiting for review", "wait"], published: ["Published", "ok"], rejected: ["Not approved", "no"] };
const badge = (s) => `<span class="badge st-${(STATUS[s] || STATUS.pending)[1]}">${(STATUS[s] || STATUS.pending)[0]}</span>`;
const when = (ui, t) => (t ? ui.fmtDate(new Date(t)) : "just now");
const excerpt = (body) => body.replace(/^## /gm, "").replace(/\*\*/g, "").replace(/^- /gm, "").replace(/\s+/g, " ").trim().slice(0, 140);
// A person's picture: a verified teacher's own photo, else the picture they chose (an older emoji choice
// shows its matching drawing), else their initial on grey. Nobody's Google photo is ever shown.
export const avatar = (ui, name, emoji, cls = "", photo = "") => isPhoto(photo)
  ? `<img class="av ${cls}" src="${photo}" alt="" width="36" height="36">`
  : avatarArt(avatarId(emoji) || DEFAULT_PICTURE, `av ${cls}`.trim(), name);
const failed = (e) => (e?.code === "permission-denied" ? "You don't have permission to do that." : e?.code === "unavailable" || !navigator.onLine ? "You seem to be offline. Try again when you're connected." : "Something went wrong. Please try again.");
const loading = (ui, title) => ui.view(`${ui.head(title, "Loading...", "", "Community")}<p class="muted">One moment...</p>`, title);

// ---------- signing in: Google, or an email address and password ----------
const GOOGLE_G = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const emailField = () => '<label class="field"><span>Email</span><input class="input" type="email" name="email" autocomplete="email" inputmode="email" maxlength="200" required></label>';

export function signInCard(ui, title, text) {
  return `<section class="card signin-card">
    <span class="sync-ic">${ui.icon("user", 26)}</span>
    <div class="auth">
      <h2>${title}</h2><p>${text}</p>
      <button class="btn google" type="button" data-signin>${GOOGLE_G} Continue with Google</button>
      <p class="auth-or"><span>or use your email</span></p>
      <div class="auth-tabs" role="tablist" aria-label="Email account">
        <button type="button" role="tab" aria-selected="true" data-auth-tab="login">Log in</button>
        <button type="button" role="tab" aria-selected="false" data-auth-tab="signup">Create account</button>
      </div>
      <form class="auth-form" data-auth="login" novalidate>
        ${emailField()}
        <label class="field"><span>Password</span><input class="input" type="password" name="password" autocomplete="current-password" required></label>
        <p class="auth-msg" role="alert" hidden></p>
        <div class="row"><button class="btn primary" type="submit">Log in</button><button class="link-btn" type="button" data-auth-tab="reset">Forgot your password?</button></div>
      </form>
      <form class="auth-form" data-auth="signup" novalidate hidden>
        ${usernameField(ui.esc)}
        ${avatarPicker(ui.esc)}
        ${emailField()}
        <label class="field"><span>Password</span><input class="input" type="password" name="password" autocomplete="new-password" minlength="8" required><small>At least 8 characters.</small></label>
        <label class="field age-field"><span>Age</span><input class="input" name="age" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" required><small>Used only to confirm you can create an account. It isn't stored.</small></label>
        <label class="check parent-ok" hidden><input type="checkbox" name="parentok"> <span>I have permission from my parent or guardian to create this account.</span></label>
        <p class="auth-msg" role="alert" hidden></p>
        <p class="small muted">By creating an account you agree to the <a href="terms/">terms</a> and <a href="privacy/">privacy policy</a>.</p>
        <button class="btn primary" type="submit">Create account</button>
      </form>
      <form class="auth-form" data-auth="reset" novalidate hidden>
        <p class="small">Enter the email you signed up with, and we'll send you a link to choose a new password.</p>
        ${emailField()}
        <p class="auth-msg" role="alert" hidden></p>
        <div class="row"><button class="btn primary" type="submit">Send reset link</button><button class="link-btn" type="button" data-auth-tab="login">Back to log in</button></div>
      </form>
      <p class="small muted">Signing in is optional: the course works without it. You choose a username and a picture, and we never keep your real name or photo. Your email address is used only to sign you in and send account emails.</p>
    </div>
  </section>`;
}

const AUTH_ERRORS = {
  "auth/email-already-in-use": "There's already an account with this email. Log in instead, or reset your password.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/weak-password": "Use at least 8 characters for your password.",
  "auth/invalid-credential": "That email and password don't match. Check them, or reset your password.",
  "auth/wrong-password": "That email and password don't match. Check them, or reset your password.",
  "auth/user-not-found": "That email and password don't match. Check them, or reset your password.",
  "auth/missing-password": "Enter your password.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.",
  "auth/network-request-failed": "Check your internet connection and try again.",
  "auth/operation-not-allowed": "Email sign-in isn't switched on yet. Please use Google for now.",
  "auth/user-disabled": "This account has been switched off.",
  "username-taken": "That username is taken. Try adding a number or another word.",
};
const authError = (e) => AUTH_ERRORS[e?.code] || "Something went wrong. Please try again.";

function showAuth(box, kind) {
  const from = box.querySelector("form[data-auth]:not([hidden]) input[name=email]")?.value;
  box.querySelectorAll("form[data-auth]").forEach((f) => (f.hidden = f.dataset.auth !== kind));
  box.querySelectorAll('[role="tab"][data-auth-tab]').forEach((t) => t.setAttribute("aria-selected", String(t.dataset.authTab === kind)));
  const form = box.querySelector(`form[data-auth="${kind}"]`), to = form.querySelector("input[name=email]");
  if (from && to && !to.value) to.value = from;
  form.querySelector(".auth-msg").hidden = true;
  ([...form.querySelectorAll("input:not([type=checkbox])")].find((i) => !i.value) || form.querySelector("input"))?.focus();
}

// The age typed at sign-up as a whole number of years (0 if it isn't one). It's only used for the check
// below and is never saved or sent anywhere.
const ageOf = (v) => (/^\d{1,3}$/.test(String(v || "").trim()) && +v >= 1 && +v <= 120 ? +v : 0);

async function submitAuth(ui, form) {
  const kind = form.dataset.auth, f = new FormData(form), msg = form.querySelector(".auth-msg"), btn = form.querySelector("[type=submit]");
  const say = (text, bad = true) => { msg.textContent = text; msg.classList.toggle("ok", !bad); msg.hidden = false; };
  const email = String(f.get("email") || "").trim(), password = String(f.get("password") || ""), username = String(f.get("username") || "").trim(), emoji = String(f.get("emoji") || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say("Enter your email address.");
  if (kind === "login" && !password) return say("Enter your password.");
  if (kind === "signup") {
    const bad = checkUsername(username);
    if (bad) return say(bad);
    const weak = passwordProblem(password, { email, username });
    if (weak) return say(weak);
    const age = ageOf(f.get("age"));
    if (!age) return say("Please enter your age.");
    if (age < 13 && !f.get("parentok")) return say("If you're under 13, please confirm you have permission from a parent or guardian.");
  }
  btn.disabled = true;
  try {
    if (kind === "login") {
      const r = await A.logInWithEmail(email, password);
      ui.notify("Signed in", `Welcome back, ${r.user.displayName || "friend"}!`);
    } else if (kind === "signup") {
      await A.signUpWithEmail(username, emoji, email, password);
      ui.notify("Account created", `Welcome, ${username}! We've emailed you a link to confirm your address.`);
      count("signup");
    } else {
      await A.resetPassword(email);
      say("If there's an account for that email, a link to choose a new password is on its way. Check your inbox.", false);
    }
  } catch (e) {
    console.warn(e);
    say(authError(e));
  } finally {
    btn.disabled = false;
  }
}

// Tabs and forms work on any page that shows the sign-in card (wired once, for the whole app)
let wired = false;
export function initAuthForms(ui) {
  if (wired) return;
  wired = true;
  wirePictures();
  // under 13: also ask to confirm a parent's or guardian's permission
  document.addEventListener("input", (e) => {
    if (e.target.name !== "age" || !e.target.form?.matches('[data-auth="signup"]')) return;
    const n = ageOf(e.target.value);
    e.target.form.querySelector(".parent-ok").hidden = !(n && n < 13);
  });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-auth-tab]");
    if (t) showAuth(t.closest(".auth"), t.dataset.authTab);
  });
  document.addEventListener("submit", (e) => {
    const form = e.target.closest?.("form[data-auth]");
    if (!form) return;
    e.preventDefault();
    submitAuth(ui, form);
  });
}

// The sign-in page (from the header). Signed in already: say so and offer the next steps.
export function signInPage(ui) {
  const title = "Sign in";
  if (!A.enabled()) return void ui.view(`${ui.head(title, "Accounts are coming soon. Check back shortly!", "", "Community")}`, title);
  const st = A.current();
  if (!st.ready) return void loading(ui, title);
  if (st.user) return void ui.view(`${ui.head(title, `You're signed in as ${ui.esc(st.profile?.name || "Learner")}.`, "", "Community")}<div class="row"><a class="btn primary" href="#/learn">Go to the course</a><a class="btn" href="#/account">Your account</a></div>`, title);
  ui.view(`${ui.head(title, "An account is optional. It saves your progress, lets you join a class and write for the blog.", "", "Community")}${signInCard(ui, "Welcome", "Log in, or create a free account in a minute.")}`, title);
}

// The username and picture form, used on #/welcome and on Your account
function profileForm(ui, st, button) {
  return `<form class="auth-form profile-form" id="profile-form" novalidate>
    ${usernameField(ui.esc, st.profile?.username ? st.profile.name : "")}
    ${avatarPicker(ui.esc, st.profile?.emoji, st.profile?.username ? st.profile.name : "")}
    <p class="auth-msg" role="alert" hidden></p>
    <button class="btn primary" type="submit">${button}</button>
  </form>`;
}
function wireProfileForm(ui, done) {
  const form = ui.$("#profile-form"), msg = form.querySelector(".auth-msg"), btn = form.querySelector("[type=submit]");
  const say = (text) => { msg.textContent = text; msg.hidden = false; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(form), username = String(f.get("username") || "").trim(), bad = checkUsername(username);
    if (bad) return say(bad);
    btn.disabled = true;
    try { await A.saveProfile(username, String(f.get("emoji") || "")); done(username); }
    catch (err) { console.warn(err); say(err?.code === "username-taken" ? AUTH_ERRORS["username-taken"] : failed(err)); btn.disabled = false; }
  };
}

// #/welcome: new Google sign-ins (and accounts from before usernames) choose a username and picture
export function welcomePage(ui) {
  const title = "Choose your username";
  const st = gate(ui, title, "Sign in to set up your profile.", "Sign in to set up your profile.");
  if (!st) return;
  ui.view(`${ui.head(title, "Pick a username, and a picture if you like. They're shown on your posts and to your teacher, instead of your real name and photo.", "", "Your profile")}
    <section class="card signin-card"><span class="sync-ic">${ui.icon("user", 26)}</span><div class="auth">${profileForm(ui, st, "Save and continue")}</div></section>`, title);
  wireProfileForm(ui, (username) => {
    ui.notify("All set", `Welcome, ${username}!`);
    let back = "#/";
    try { back = sessionStorage.getItem("asl-back") || "#/"; sessionStorage.removeItem("asl-back"); } catch {}
    location.replace(location.pathname + location.search + safeBack(back));
  });
}

// #/account: your account, and deleting it with everything saved in it
export function accountPage(ui) {
  const title = "Your account";
  const st = gate(ui, title, "Sign in to see your account.", "Sign in to see your account.");
  if (!st) return;
  const u = st.user, google = u.providerData.some((p) => p.providerId === "google.com");
  ui.view(`${ui.head(title, "What's saved in your account, and how to delete it.", "", "Community")}
    <section class="card signin-card">
      ${avatar(ui, st.profile?.name, st.profile?.emoji, "big", A.isTeacher() ? st.profile?.photo : "")}
      <div class="auth">
        <h2>${ui.esc(st.profile?.name || "Learner")}</h2>
        <p class="small muted">${ui.esc(u.email || "")} · ${google ? "Signs in with Google" : "Signs in with email and password"}${A.needsConfirm() ? " · email not confirmed yet" : ""}</p>
        <p>Your account keeps your username and picture, your progress, the classes you've joined or teach, your certificate link if you made one, and any blog posts you wrote. <a href="privacy/">Privacy policy</a></p>
      </div>
    </section>
    <section class="card">
      <h2>Your username and picture</h2>
      ${profileForm(ui, st, "Save changes")}
    </section>
    ${teacherSection(ui, st)}
    <section class="card danger-zone">
      <h2>Delete my account</h2>
      <p>This deletes your account and everything saved in it: your progress, classes (as a student you leave them; as a teacher they're deleted for everyone), your certificate link and your blog posts. It can't be undone.</p>
      ${A.isSuper() ? `<p class="auth-msg">Super admin accounts can't be deleted here, so the site always has someone in charge.</p>` : `
      <label class="field"><span>Type DELETE to confirm</span><input class="input" id="confirm-del" autocomplete="off" spellcheck="false"></label>
      <button class="btn danger" type="button" id="do-del" disabled>Delete my account and data</button>
      <p class="auth-msg" id="del-msg" role="alert" hidden></p>`}
    </section>`, title);
  wireProfileForm(ui, (username) => { ui.notify("Saved", `You're now ${username}.`); accountPage(ui); });
  wireTeacherSection(ui);
  const box = ui.$("#confirm-del");
  if (!box) return;
  const btn = ui.$("#do-del"), msg = ui.$("#del-msg");
  const say = (t) => { msg.textContent = t; msg.hidden = false; };
  box.oninput = () => { btn.disabled = box.value.trim().toUpperCase() !== "DELETE"; };
  btn.onclick = async () => {
    if (!A.recentSignIn()) return say("For your safety, please sign out and sign in again, then come back here to delete your account.");
    btn.disabled = true;
    say("Deleting...");
    try {
      await deleteEverything();
      count("account-deleted");
      ui.notify("Account deleted", "Your account and everything in it are gone. You can still use the course without one.");
      location.hash = "#/";
    } catch (e) {
      console.warn(e);
      btn.disabled = false;
      say(e?.code === "auth/requires-recent-login" ? "For your safety, please sign out and sign in again, then try once more." : failed(e));
    }
  };
}

// Verified teachers: ask for it (an admin checks the school), then add a photo for your students to see
function teacherSection(ui, st) {
  const school = st.profile?.school || "";
  if (A.isTeacher()) return `<section class="card teacher-card" id="teacher">
      <h2>${A.role() === "teacher" ? "You're a verified teacher" : "Your photo"}</h2>
      <p>Add a photo of yourself to use instead of your initial or a drawing. Your students see it in Classes, next to your name. Students can't add photos.</p>
      <div class="row photo-row">${avatar(ui, st.profile?.name, st.profile?.emoji, "big", st.profile?.photo)}
        <label class="btn small"><input type="file" id="photo-in" accept="image/jpeg,image/png,image/webp" hidden> Choose a photo</label>
        ${isPhoto(st.profile?.photo) ? `<button class="btn small ghost" type="button" id="photo-del">Remove photo</button>` : ""}</div>
      <p class="auth-msg" id="photo-msg" role="alert" hidden></p>
      ${A.role() === "teacher" ? `<p class="small muted">Verified teachers also see each student's progress lesson by lesson, can download it as a spreadsheet, and can post announcements for their classes.</p>` : ""}
    </section>`;
  if (school) return `<section class="card teacher-card" id="teacher">
      <h2>Teacher account: waiting for a check</h2>
      <p>Thanks! We'll check <b>${ui.esc(school)}</b> and verify your account soon. You can use classes as normal in the meantime.</p>
      <button class="btn small ghost" type="button" id="teach-cancel">Withdraw my request</button>
    </section>`;
  return `<section class="card teacher-card" id="teacher">
      <h2>Are you a teacher?</h2>
      <p>Verified teachers can add a photo, see each student's progress lesson by lesson, download it as a spreadsheet, and post announcements for their classes. Tell us your school and we'll check it.</p>
      <form class="row" id="teach-ask" novalidate>
        <label class="sr" for="school">Your school</label>
        <input class="input" id="school" maxlength="100" placeholder="Your school's name" autocomplete="organization">
        <button class="btn primary" type="submit">Ask to be verified</button>
      </form>
      <p class="auth-msg" id="teach-msg" role="alert" hidden></p>
    </section>`;
}
function wireTeacherSection(ui) {
  const say = (id, t) => { const m = ui.$(id); if (m) { m.textContent = t; m.hidden = false; } };
  const ask = ui.$("#teach-ask");
  if (ask) ask.onsubmit = async (e) => {
    e.preventDefault();
    const school = ui.$("#school").value.trim().replace(/\s+/g, " ");
    if (school.length < 3) return say("#teach-msg", "Enter your school's name.");
    if (ui.findSensitive(school).length) return say("#teach-msg", "Just the school's name, please, without contact details.");
    try { await A.requestTeacher(school); ui.notify("Request sent", "We'll check it soon."); accountPage(ui); } catch (err) { say("#teach-msg", failed(err)); }
  };
  const cancel = ui.$("#teach-cancel");
  if (cancel) cancel.onclick = async () => { try { await A.requestTeacher(""); accountPage(ui); } catch (err) { ui.notify("That didn't work", failed(err), "alert", "info"); } };
  const pick = ui.$("#photo-in");
  if (pick) pick.onchange = async () => {
    const file = pick.files?.[0];
    if (!file) return;
    try { await A.savePhoto(await photoFromFile(file)); ui.notify("Photo saved", "Your students will see it in Classes."); accountPage(ui); }
    catch (err) { console.warn(err); say("#photo-msg", err?.code ? failed(err) : err.message); }
  };
  const del = ui.$("#photo-del");
  if (del) del.onclick = async () => { try { await A.savePhoto(""); accountPage(ui); } catch (err) { say("#photo-msg", failed(err)); } };
}

// Email accounts confirm their address before they can post (the database rules check it too)
function confirmCard(ui, title, st, again) {
  ui.view(`${ui.head(title, "One more step before you can write.", "", "Community")}
    <section class="card signin-card">
      <span class="sync-ic">${ui.icon("mail", 26)}</span>
      <div class="auth">
        <h2>Confirm your email</h2>
        <p>We sent a link to <b>${ui.esc(st.user.email || "your email")}</b>. Open it, then come back here and press the button. If you can't find it, check your spam folder.</p>
        <div class="row"><button class="btn primary" type="button" data-confirm-check>I've confirmed it</button><button class="btn" type="button" data-confirm-resend>Send the email again</button></div>
        <p class="auth-msg" role="alert" hidden></p>
      </div>
    </section>`, title);
  const msg = ui.$(".auth-msg");
  const say = (text, bad = true) => { msg.textContent = text; msg.classList.toggle("ok", !bad); msg.hidden = false; };
  ui.$("[data-confirm-check]").onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      if (await A.checkConfirmed()) { ui.notify("Email confirmed", "Thanks! You can write your post now."); return again(); }
      say("It isn't confirmed yet. Open the link in the email, then press the button again.");
    } catch (err) { say(authError(err)); }
    e.target.disabled = false;
  };
  ui.$("[data-confirm-resend]").onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { await A.resendConfirm(); say("Sent! Check your inbox.", false); } catch (err) { say(authError(err)); }
    e.target.disabled = false;
  };
}

// Shown until accounts are switched on, and while a returning session is restored
function gate(ui, title, lead, signInText) {
  const st = A.current();
  if (!A.enabled()) return void ui.view(`${ui.head(title, "Accounts are coming soon. Check back shortly!", "", "Community")}`, title);
  if (!st.ready) return void loading(ui, title);
  if (!st.user) return void ui.view(`${ui.head(title, lead, "", "Community")}${signInCard(ui, "Sign in to continue", signInText)}`, title);
  return st;
}

// ---------- the editor (people's posts, official posts, admin edits) ----------
const GUIDE = `<aside class="callout"><strong>Before you post</strong><ul>
  <li>An admin reads every post before it appears on the blog.</li>
  <li>Keep it kind, honest and about using AI well.</li>
  <li>Never include personal details, yours or anyone else's: addresses, phone numbers, school names or passwords.</li>
  <li>Write in your own words. If AI helped, say so!</li></ul></aside>`;

function editorHtml(ui, { title = "", body = "", submit, cancel, extra = "" }) {
  return `
  <form class="card editor" id="ed" novalidate>
    <label class="field"><span>Title</span><input class="input" name="title" maxlength="${C.LIMITS.title[1]}" value="${ui.esc(title)}" placeholder="e.g. How I check AI answers before I trust them" autocomplete="off"></label>
    <div class="ed-tabs" role="tablist">
      <button type="button" class="chip on" data-tab="write" role="tab" aria-selected="true">Write</button>
      <button type="button" class="chip" data-tab="preview" role="tab" aria-selected="false">Preview</button>
      <span class="small muted ed-count" id="ed-count"></span>
    </div>
    <label class="field ed-write"><span class="sr">Your post</span><textarea name="body" rows="14" maxlength="${C.LIMITS.body[1]}" placeholder="Write your post here...">${ui.esc(body)}</textarea></label>
    <div class="ed-preview lesson" id="ed-prev" hidden></div>
    <p class="small muted ed-help">Blank line: new paragraph · <code>- </code> starts a list · <code>## </code> makes a heading · <code>**bold**</code></p>
    ${extra}
    <div id="ed-msg" role="status"></div>
    <div class="row"><button class="btn primary" type="submit">${submit}</button><a class="btn" href="${cancel}">Cancel</a></div>
  </form>`;
}

function bindEditor(ui, onSubmit) {
  const f = ui.$("#ed"), msg = ui.$("#ed-msg"), prev = ui.$("#ed-prev");
  const val = () => ({ title: f.elements.title.value, body: f.elements.body.value });
  const count = () => (ui.$("#ed-count").textContent = `${f.elements.body.value.trim().length.toLocaleString("en")} / ${C.LIMITS.body[1].toLocaleString("en")}`);
  f.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => {
    const p = b.dataset.tab === "preview";
    f.querySelectorAll("[data-tab]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
    f.querySelector(".ed-write").hidden = p;
    prev.hidden = !p;
    if (p) prev.innerHTML = `<h1>${ui.esc(val().title.trim() || "Your title")}</h1>${ui.md(val().body || "Nothing to preview yet.")}`;
  }));
  f.elements.body.oninput = count;
  count();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = val(), problems = C.checkPost(v), secret = ui.findSensitive(v.title + "\n" + v.body);
    if (secret.length) problems.push(`This looks like it contains ${secret.join(" and ")}. Please remove personal details first.`);
    if (problems.length) return void (msg.innerHTML = `<div class="warn">${ui.icon("alert", 18)}<span>${problems.map(ui.esc).join("<br>")}</span></div>`);
    const btn = f.querySelector('[type="submit"]'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Saving...";
    msg.innerHTML = "";
    try {
      await onSubmit(v);
    } catch (err) {
      console.warn(err);
      msg.innerHTML = `<div class="warn">${ui.icon("alert", 18)}<span>${failed(err)}</span></div>`;
      btn.disabled = false;
      btn.textContent = label;
    }
  };
}

// ---------- people's side ----------
export async function writePage(ui, id) {
  const title = id ? "Edit your post" : "Write a post";
  const st = gate(ui, title, "Share what you've learned about using AI well. Posts appear on the blog once an admin approves them.", "Sign in, or create a free account, to write for the AI Skills Lab blog.");
  if (!st) return;
  if (A.needsConfirm()) return void confirmCard(ui, title, st, () => writePage(ui, id));
  let post = null;
  if (id) {
    post = await C.getPost(id).catch(() => null);
    if (!post || post.authorUid !== st.user.uid || post.status === "published")
      return void ui.view(`${ui.head(title, "This post can't be edited. Published posts can only be changed by an admin.", "", "Community")}<a class="btn" href="#/my-posts">My posts</a>`, title);
  }
  ui.view(`${ui.head(title, "Share what you've learned about using AI well. Posts appear on the blog once an admin approves them.", "", "Community")}
    <div class="write-wrap">${editorHtml(ui, { title: post?.title, body: post?.body, submit: id ? "Save and send for review" : "Send for review", cancel: "#/my-posts" })}${GUIDE}</div>`, title);
  bindEditor(ui, async (v) => {
    id ? await C.updateMyPost(id, v) : await C.submitPost(v);
    ui.notify("Sent for review", "An admin will read your post soon. Thanks for writing!");
    location.hash = "#/my-posts";
  });
}

export async function myPostsPage(ui) {
  const st = gate(ui, "My posts", "Your blog posts and where they're up to.", "Sign in to see the posts you've written.");
  if (!st) return;
  loading(ui, "My posts");
  let posts;
  try { posts = await C.myPosts(); } catch (e) {
    return void ui.view(`${ui.head("My posts", failed(e), "", "Community")}`, "My posts");
  }
  if (location.hash !== "#/my-posts") return;
  ui.view(`${ui.head("My posts", "Your blog posts and where they're up to. Posts appear on the blog once an admin approves them.", "", "Community")}
    <p><a class="btn primary" href="#/write">${ui.icon("pencil", 16)} Write a new post</a></p>
    ${posts.length ? `<div class="mine">${posts.map((p) => `
      <article class="card mine-row">
        <div class="mine-main">
          <h3>${ui.esc(p.title)}</h3>
          <p class="small muted">${badge(p.status)} <span>${p.status === "published" ? "Published" : "Updated"} ${when(ui, p.status === "published" ? p.publishedAt : p.updatedAt || p.createdAt)}</span></p>
          ${p.status === "rejected" && p.note ? `<p class="mine-note"><b>Note from the admin:</b> ${ui.esc(p.note)}</p>` : ""}
        </div>
        <div class="row">${p.status === "published" ? `<a class="btn small" href="#/blog/c/${p.id}">View</a>` : `<a class="btn small" href="#/write/${p.id}">Edit</a>`}<button class="btn small ghost" type="button" data-del="${p.id}">Delete</button></div>
      </article>`).join("")}</div>` : `<p class="muted">You haven't written any posts yet.</p>`}`, "My posts");
  document.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
    if (!confirm("Delete this post? This can't be undone.")) return;
    try { await C.deletePost(b.dataset.del); ui.notify("Post deleted", "It's gone for good."); myPostsPage(ui); }
    catch (e) { ui.notify("Couldn't delete", failed(e), "alert", "info"); }
  }));
}

// Community posts on the Blog page (filled in after the page shows)
export async function communitySection(ui, el) {
  if (!el || !C.online()) return;
  let posts = [];
  try { posts = await C.publishedPosts(); } catch (e) { console.warn(e); }
  if (!el.isConnected) return;
  const write = A.enabled() ? `<a class="card post-card c-write" href="#/write"><div class="pc-body"><span class="meta">Community</span><h3>Write for the blog</h3><p>Share what you've learned about using AI safely and well. Sign in or create a free account, and an admin will review your post.</p><span class="btn small">${ui.icon("pencil", 16)} Write a post</span></div></a>` : "";
  el.innerHTML = `<h2>From the community</h2>
    <div class="grid3">${posts.map((p) => `
      <a class="card post-card c-post" href="#/blog/c/${p.id}"><div class="pc-body">
        <span class="meta">${when(ui, p.publishedAt)} · ${p.official ? "From the team" : "Community post"}</span>
        <h3>${ui.esc(p.title)}</h3><p>${ui.esc(excerpt(p.body))}...</p>
        <span class="c-by">${avatar(ui, p.authorName, p.authorEmoji, "sm")}${ui.esc(p.authorName)}</span>
      </div></a>`).join("")}${write}</div>
    ${posts.length ? "" : `<p class="muted small">No community posts yet. Yours could be the first!</p>`}`;
}

export async function communityPostPage(ui, id) {
  ui.view(`<article class="post"><p class="crumb"><a href="#/blog">← All posts</a></p><p class="muted">Loading...</p></article>`, "Blog");
  const p = await C.publishedPost(id).catch(() => null);
  if (location.hash !== `#/blog/c/${id}`) return;
  if (!p) return void ui.view(`<section class="page-head center"><h1>Post not found</h1><p class="lead">This post isn't available. It may have been removed.</p><a class="btn primary" href="#/blog">Back to the blog</a></section>`, "Not found");
  ui.view(`
  <article class="post">
    <p class="crumb"><a href="#/blog">← All posts</a> <span class="tag">${p.official ? "From the team" : "Community post"}</span></p>
    <h1>${ui.esc(p.title)}</h1>
    <div class="byline">${avatar(ui, p.authorName, p.authorEmoji)}<span>By ${ui.esc(p.authorName)} · ${when(ui, p.publishedAt)}</span></div>
    ${ui.md(p.body)}
    <aside class="callout try"><strong>Want to write for the blog?</strong><p>Share what you've learned about using AI well. An admin reviews every post.</p><a class="btn small" href="#/write">Write a post</a></aside>
  </article>`, p.title, excerpt(p.body));
}

// ---------- admin panel ----------
const TABS = [["review", "Review"], ["posts", "Posts"], ["new", "New post"], ["kai", "Control Kai"], ["stats", "Visitors"], ["users", "Users"]];

export async function adminPage(ui, tab = "review", arg) {
  const st = gate(ui, "Admin panel", "For admins only.", "Sign in with your admin account to open the admin panel.");
  if (!st) return;
  if (!A.isAdmin()) {
    // they may have been made an admin since they signed in
    const before = A.role();
    await A.refreshProfile().catch(() => {});
    if (A.role() !== before) return; // the page redraws itself for the new role
    if (!A.isAdmin()) return void ui.view(`${ui.head("Admin panel", "Your account doesn't have admin access. Ask the super admin if you need it.", "", "Admin")}`, "Admin panel");
  }
  const sup = A.isSuper();
  const nav = `<nav class="subnav admin-tabs" aria-label="Admin">${TABS.filter(([, , s]) => !s || sup).map(([k, t]) => `<a href="#/admin/${k}"${k === tab || (tab === "edit" && k === "posts") ? ' class="on" aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  const page = (inner, lead) => ui.view(`${nav}${ui.head("Admin panel", lead, "", sup ? "Super admin" : "Admin")}${inner}`, "Admin panel");
  const P = { review, posts, new: newPost, edit, kai, users, stats }[tab] || review;
  return P(ui, page, arg);
}

// ---------- visitors: cookie-free counts (stats.js) ----------
const PAGE_NAMES = { home: "Home", learn: "Course map", lesson: "Lessons", practice: "Practice", daily: "Daily challenge", game: "Safe or Not?", library: "Prompt Library",
  builder: "Prompt Builder", final: "Final Challenge", glossary: "Glossary", tutor: "Talk to Kai", blog: "Blog", parents: "Parents", teach: "Teacher pack",
  class: "Classes", certificate: "Certificate", verify: "Certificate checks", signin: "Sign in", write: "Write a post", kai: "Kai's wardrobe", sync: "Move progress" };
const pageName = (k) => k.startsWith("view:") ? PAGE_NAMES[k.slice(5)] || k.slice(5) : `Search page: /${k.slice(5).replace(/-/g, "/")}`;
async function stats(ui, page) {
  const lead = "The last 14 days. No cookies or IDs: just how often each page, lesson and quiz pass happened (once per visit).";
  page(`<p class="muted">Counting...</p>`, lead);
  let data;
  try { data = await readStats(A.firebase, 14); } catch (e) { return page(`<p class="muted">${failed(e)}</p>`, lead); }
  const { days, counts } = data, totals = {};
  for (const d of days) for (const [k, v] of Object.entries(counts[d])) totals[k] = (totals[k] || 0) + v;
  const isView = (k) => k.startsWith("view:") || k.startsWith("page:");
  const perDay = days.map((d) => [d, Object.entries(counts[d]).filter(([k]) => isView(k)).reduce((n, [, v]) => n + v, 0)]);
  const max = Math.max(1, ...perDay.map(([, n]) => n)), sum = (pre) => Object.entries(totals).filter(([k]) => k.startsWith(pre)).reduce((n, [, v]) => n + v, 0);
  const top = Object.entries(totals).filter(([k]) => isView(k)).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const rows = lessons.map((l) => [l, totals["open:" + l.id] || 0, totals["pass:" + l.id] || 0]);
  page(`<div class="stats">
      <div class="card stat"><b>${sum("view:") + sum("page:")}</b><span>Page visits</span></div>
      <div class="card stat"><b>${sum("open:")}</b><span>Lessons started</span></div>
      <div class="card stat"><b>${sum("pass:")}</b><span>Quizzes passed</span></div>
      <div class="card stat"><b>${(totals.signup || 0) + (totals.certificate || 0)}</b><span>Sign-ups and certificates</span></div>
    </div>
    <section class="card"><h2>Visits per day</h2><div class="day-bars">${perDay.map(([d, n]) => `<div class="dbar" title="${d}: ${n}"><i style="height:${Math.round((n / max) * 100)}%"></i><span>${d.slice(8)}</span></div>`).join("")}</div></section>
    <div class="class-grid">
      <section class="card"><h2>Most visited</h2>${top.length ? `<table class="sync-table"><tbody>${top.map(([k, v]) => `<tr><th scope="row">${ui.esc(pageName(k))}</th><td>${v}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">No visits counted yet.</p>`}</section>
      <section class="card"><h2>Lessons: started and passed</h2><table class="sync-table"><thead><tr><th>Lesson</th><th>Started</th><th>Passed</th></tr></thead><tbody>${rows.map(([l, o, p]) => `<tr><th scope="row">${ui.esc(l.title)}</th><td>${o}</td><td>${p}</td></tr>`).join("")}</tbody></table></section>
    </div>`, lead);
}

const row = (ui, p, actions) => `
  <article class="card adm-post" data-id="${p.id}">
    <div class="adm-head">
      ${avatar(ui, p.authorName, p.authorEmoji)}
      <div><h3>${ui.esc(p.title)}</h3><p class="small muted">${ui.esc(p.authorName)} · ${badge(p.status)}${p.official ? ' <span class="badge">Official</span>' : ""} · ${when(ui, p.updatedAt || p.createdAt)}</p></div>
    </div>
    <details class="adm-body"><summary>Read the post</summary><div class="lesson">${ui.md(p.body)}</div></details>
    ${p.note ? `<p class="mine-note"><b>Note:</b> ${ui.esc(p.note)}</p>` : ""}
    <div class="row adm-act">${actions}</div>
  </article>`;

async function review(ui, page) {
  page(`<p class="muted">Loading the review queue...</p>`, "Posts waiting for review. Approve them to publish, or send them back with a note.");
  let list;
  try { list = await C.postsByStatus("pending"); } catch (e) { return void page(`<p class="warn">${failed(e)}</p>`, "Posts waiting for review."); }
  if (location.hash.replace(/\/$/, "") !== "#/admin" && location.hash !== "#/admin/review") return;
  page(list.length ? `<div class="adm-list">${list.map((p) => row(ui, p, `
      <button class="btn small primary" type="button" data-act="approve">Approve</button>
      <button class="btn small" type="button" data-act="reject">Send back</button>
      <a class="btn small" href="#/admin/edit/${p.id}">Edit</a>
      <button class="btn small ghost" type="button" data-act="delete">Delete</button>`)).join("")}</div>`
    : `<section class="card adm-empty">${ui.icon("check", 28)}<p>All caught up! No posts are waiting for review.</p></section>`,
    `${list.length} post${list.length === 1 ? "" : "s"} waiting for review. Approve them to publish, or send them back with a note.`);
  bindActions(ui, () => review(ui, page));
}

async function posts(ui, page) {
  page(`<p class="muted">Loading posts...</p>`, "Published and returned posts.");
  let pub, rej;
  try { [pub, rej] = await Promise.all([C.postsByStatus("published"), C.postsByStatus("rejected")]); } catch (e) { return void page(`<p class="warn">${failed(e)}</p>`, "Posts."); }
  if (location.hash !== "#/admin/posts") return;
  const actions = (p) => `${p.status === "published" ? `<a class="btn small" href="#/blog/c/${p.id}">View</a><button class="btn small" type="button" data-act="unpublish">Unpublish</button>` : `<button class="btn small primary" type="button" data-act="approve">Approve</button>`}<a class="btn small" href="#/admin/edit/${p.id}">Edit</a><button class="btn small ghost" type="button" data-act="delete">Delete</button>`;
  page(`<p><a class="btn primary small" href="#/admin/new">${ui.icon("pencil", 16)} New official post</a></p>
    <h2>Published (${pub.length})</h2>${pub.length ? `<div class="adm-list">${pub.map((p) => row(ui, p, actions(p))).join("")}</div>` : `<p class="muted">Nothing published yet.</p>`}
    <h2>Sent back (${rej.length})</h2>${rej.length ? `<div class="adm-list">${rej.map((p) => row(ui, p, actions(p))).join("")}</div>` : `<p class="muted">None.</p>`}`,
    "Every community and official post. Unpublishing sends a post back to the review queue.");
  bindActions(ui, () => posts(ui, page));
}

function bindActions(ui, refresh) {
  document.querySelectorAll(".adm-post [data-act]").forEach((b) => (b.onclick = async () => {
    const card = b.closest(".adm-post"), id = card.dataset.id, act = b.dataset.act;
    try {
      if (act === "approve") { await C.moderate(id, "published"); ui.notify("Published", "The post is live on the blog."); }
      else if (act === "unpublish") { await C.moderate(id, "pending", "Unpublished by an admin."); ui.notify("Unpublished", "The post is back in the review queue."); }
      else if (act === "reject") {
        const note = prompt("Send it back with a note for the author (optional):", "Thanks for writing! Please ");
        if (note === null) return;
        await C.moderate(id, "rejected", note.trim());
        ui.notify("Sent back", "The author can see your note, fix the post and send it again.");
      } else if (act === "delete") {
        if (!confirm("Delete this post for good?")) return;
        await C.deletePost(id);
        ui.notify("Deleted", "The post has been removed.");
      }
      refresh();
    } catch (e) { ui.notify("That didn't work", failed(e), "alert", "info"); }
  }));
}

function newPost(ui, page) {
  page(editorHtml(ui, { submit: "Publish now", cancel: "#/admin/posts", extra: `<p class="small muted">Official posts are published straight away and labelled "From the team".</p>` }), "Write an official post. It goes live as soon as you publish it.");
  bindEditor(ui, async (v) => {
    const id = await C.submitPost(v, { official: true });
    ui.notify("Published", "Your post is live on the blog.");
    location.hash = `#/blog/c/${id}`;
  });
}

async function edit(ui, page, id) {
  const p = id && (await C.getPost(id).catch(() => null));
  if (!p) return void page(`<p class="warn">That post doesn't exist any more.</p>`, "Edit a post.");
  page(editorHtml(ui, { title: p.title, body: p.body, submit: "Save changes", cancel: "#/admin/posts", extra: `<p class="small muted">Editing a post by ${ui.esc(p.authorName)}. Its status stays ${(STATUS[p.status] || STATUS.pending)[0].toLowerCase()}.</p>` }), "Edit a post.");
  bindEditor(ui, async (v) => {
    await C.adminEdit(id, v);
    ui.notify("Saved", "Your changes are saved.");
    location.hash = p.status === "pending" ? "#/admin/review" : "#/admin/posts";
  });
}

async function kai(ui, page) {
  const s = await C.fetchKai().catch(() => C.cachedKai());
  page(`
  <div class="kai-admin">
    <form class="card kai-form" id="kf">
      <label class="field"><span>Announcement <small>Kai says this first on the home page. Leave empty for none.</small></span><input class="input" name="announcement" maxlength="${C.LIMITS.announcement[1]}" value="${ui.esc(s.announcement)}" placeholder="e.g. New lesson this week: spotting AI scams!"></label>
      <label class="field"><span>Kai's tips <small>One per line, up to ${C.LIMITS.tips}. He rotates them on the home page. Leave empty for his usual tips.</small></span><textarea name="tips" rows="7" placeholder="Rule 1: never share passwords with a chatbot.">${ui.esc(s.tips.join("\n"))}</textarea></label>
      <label class="field"><span>Greeting in Talk to Kai <small>His first message. Leave empty for the usual one.</small></span><textarea name="greeting" rows="3" maxlength="${C.LIMITS.greeting[1]}">${ui.esc(s.greeting)}</textarea></label>
      <label class="check"><input type="checkbox" name="buddy"${s.buddy !== false ? " checked" : ""}> Kai pops up in the corner to cheer during quizzes, games and read-aloud</label>
      <div id="kf-msg" role="status"></div>
      <div class="row"><button class="btn primary" type="submit">Save for everyone</button><button class="btn" type="button" id="kf-try">Preview</button></div>
      ${s.updatedBy ? `<p class="small muted">Last changed by ${ui.esc(s.updatedBy)}${s.updatedAt ? ", " + when(ui, s.updatedAt) : ""}.</p>` : ""}
    </form>
    <aside class="card kai-prev">
      <div class="kai tutor-face" id="kp"><div class="kai-stage"><img class="guide-img" src="assets/guide.webp" alt="" width="467" height="1140" decoding="async"></div><p class="guide-say"><span>Press Preview to hear my lines.</span></p></div>
      <p class="small muted">Preview shows Kai's lines here only. Nothing changes for visitors until you save.</p>
    </aside>
  </div>`, "Choose what Kai says around the site, and whether he pops up to cheer people on.");
  let face = null;
  import("./guide.js").then((m) => { const el = ui.$("#kp"); if (el) face = m.mountGuide(el, { view: m.VIEWS.bust, tips: false, still: ui.reduced() }); }).catch(() => {});
  const f = ui.$("#kf");
  const read = () => ({
    announcement: f.elements.announcement.value.trim(),
    tips: f.elements.tips.value.split("\n").map((t) => t.trim()).filter(Boolean),
    greeting: f.elements.greeting.value.trim(),
    buddy: f.elements.buddy.checked,
  });
  let n = 0, timer = 0;
  ui.$("#kf-try").onclick = () => {
    const v = read(), lines = [v.announcement, ...v.tips, v.greeting].filter(Boolean);
    clearTimeout(timer);
    if (!lines.length) return face?.say("Add a line, then press Preview.", 3);
    n = 0;
    const next = () => { if (!face || n >= lines.length || !ui.$("#kp")) return; face.react(n ? "wave" : "cheer", lines[n], 3.5); n++; timer = setTimeout(next, 3800); };
    next();
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = read(), problems = C.checkKai(v), msg = ui.$("#kf-msg");
    if (problems.length) return void (msg.innerHTML = `<div class="warn">${ui.icon("alert", 18)}<span>${problems.map(ui.esc).join("<br>")}</span></div>`);
    try {
      await C.saveKai(v);
      msg.innerHTML = "";
      ui.applyKai?.(v);
      ui.notify("Kai is updated", "Everyone sees the new lines from their next visit.");
      face?.react("celebrate", "Thanks! I'll say that from now on.", 3);
    } catch (err) { msg.innerHTML = `<div class="warn">${ui.icon("alert", 18)}<span>${failed(err)}</span></div>`; }
  };
}

async function users(ui, page) {
  page(`<p class="muted">Loading people...</p>`, "Everyone who has signed in.");
  let list;
  try { list = await C.listUsers(); } catch (e) { return void page(`<p class="warn">${failed(e)}</p>`, "People."); }
  if (location.hash !== "#/admin/users") return;
  const me = A.current().user.uid, sup = A.isSuper();
  const ROLE = { user: "User", teacher: "Verified teacher", admin: "Admin", super: "Super admin" };
  const asks = list.filter((u) => u.role === "user" && u.school);
  // which roles can I give this person? (admins verify teachers; only the super admin makes admins)
  const options = (u) => (sup ? ["user", "teacher", "admin"] : ["user", "teacher"]);
  const editable = (u) => u.uid !== me && u.role !== "super" && (sup || ["user", "teacher"].includes(u.role || "user"));
  page(`${asks.length ? `<section class="card teach-asks"><h2>Teacher requests</h2><ul class="class-list">${asks.map((u) => `<li><span>${avatar(ui, u.name, u.emoji, "sm")} <b>${ui.esc(u.name || "Learner")}</b><small>${ui.esc(u.school)}</small></span><span class="row"><button class="btn small primary" type="button" data-verify="${ui.esc(u.uid)}">Verify</button><button class="btn small ghost" type="button" data-decline="${ui.esc(u.uid)}">Decline</button></span></li>`).join("")}</ul><p class="small muted">Check the school is real before you verify. Verified teachers can add a photo and see their students' lesson-by-lesson progress.</p></section>` : ""}
  <div class="table-wrap"><table class="sync-table users-table">
    <thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Joined</th></tr></thead>
    <tbody>${list.map((u) => `<tr>
      <td class="u-name">${avatar(ui, u.name, u.emoji, "sm", u.role === "teacher" ? u.photo : "")}<span>${ui.esc(u.name || "Learner")}${u.uid === me ? " (you)" : ""}${u.school ? `<small class="muted"> · ${ui.esc(u.school)}</small>` : ""}</span></td>
      <td>${!editable(u) ? `<span class="badge${u.role === "super" ? " ok" : ""}">${ROLE[u.role] || "User"}</span>`
        : `<select class="input role-pick" data-uid="${ui.esc(u.uid)}" aria-label="Role for ${ui.esc(u.name || "Learner")}">${options(u).map((r) => `<option value="${r}"${(u.role || "user") === r ? " selected" : ""}>${ROLE[r]}</option>`).join("")}</select>`}</td>
      <td class="small muted">${u.createdAt ? when(ui, u.createdAt) : ""}</td></tr>`).join("")}</tbody>
  </table></div>`, `${list.length} ${list.length === 1 ? "person has" : "people have"} signed in. Admins review posts, control Kai and verify teachers. ${sup ? "Only you, the super admin, can make admins." : "Only the super admin can make admins."}`);
  const done = { admin: "They can now review posts, control Kai and verify teachers.", teacher: "They're now a verified teacher.", user: "They're a regular user again." };
  document.querySelectorAll(".role-pick").forEach((s) => (s.onchange = async () => {
    try { await C.setRole(s.dataset.uid, s.value); ui.notify("Role updated", done[s.value]); }
    catch (e) { ui.notify("That didn't work", failed(e), "alert", "info"); users(ui, page); }
  }));
  document.querySelectorAll("[data-verify]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { await C.setRole(b.dataset.verify, "teacher"); ui.notify("Teacher verified", done.teacher); users(ui, page); }
    catch (e) { b.disabled = false; ui.notify("That didn't work", failed(e), "alert", "info"); }
  }));
  document.querySelectorAll("[data-decline]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { await C.declineTeacher(b.dataset.decline); ui.notify("Request declined", "It's been removed from the list."); users(ui, page); }
    catch (e) { b.disabled = false; ui.notify("That didn't work", failed(e), "alert", "info"); }
  }));
}
