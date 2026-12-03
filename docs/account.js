// Signing in is optional: the course works without an account. Accounts save progress, join classes and
// write blog posts. Sign-in is with Google, or with an email address and password, through Firebase
// Authentication; each person has a profile in Firestore (users/{uid}) with their username, emoji
// picture (profile.js) and role: "user", "admin" or "super" (super admin). We never keep a real name or
// photo from Google. Email accounts confirm their address before they can post.
// The Firebase SDK (vendor/firebase) only loads when someone signs in, or returns already signed in.
import { firebaseConfig, configured, emulators, EMU } from "./firebase-config.js";
import { usernameKey, isAvatar } from "./profile.js";

const FLAG = "asl-auth"; // this browser has a signed-in session, so load the SDK on startup to restore it
const REDIRECT = "asl-auth-redirect"; // a redirect sign-in is on its way back

let fb = null, loading = null, signingUp = false; // signingUp: an email account is being made with its username
let state = { user: null, profile: null, ready: false };
const subs = new Set();

export const enabled = () => configured() || emulators();
export const current = () => state;
export const role = () => state.profile?.role || (state.user ? "user" : null);
export const isAdmin = () => role() === "admin" || role() === "super";
export const isSuper = () => role() === "super";
// Verified teachers (approved by an admin) get extra classroom tools and may use a photo; admins too
export const isTeacher = () => ["teacher", "admin", "super"].includes(role());
export function onAccount(fn) {
  subs.add(fn);
  fn(state);
  return () => subs.delete(fn);
}
const emit = () => subs.forEach((fn) => fn(state));
// Wait for the account state to reach a condition (e.g. a new account's profile exists)
function until(ok) {
  return new Promise((resolve) => {
    const fn = (st) => { if (ok(st)) { subs.delete(fn); resolve(st); } };
    subs.add(fn);
    fn(state);
  });
}
const remember = (on) => { try { on ? localStorage.setItem(FLAG, "1") : localStorage.removeItem(FLAG); } catch {} };

// Firebase, loaded once: { sdk, app, auth, db }
export function firebase() {
  if (fb) return Promise.resolve(fb);
  return (loading ||= (async () => {
    const sdk = await import("./vendor/firebase/firebase.js");
    const emu = emulators();
    const app = sdk.initializeApp(emu ? { apiKey: "demo-key", authDomain: "127.0.0.1", projectId: EMU.projectId, appId: "demo" } : firebaseConfig);
    const auth = sdk.initializeAuth(app, { persistence: [sdk.indexedDBLocalPersistence, sdk.browserLocalPersistence], popupRedirectResolver: sdk.browserPopupRedirectResolver });
    const db = sdk.getFirestore(app);
    if (emu) {
      sdk.connectAuthEmulator(auth, EMU.auth, { disableWarnings: true });
      sdk.connectFirestoreEmulator(db, ...EMU.firestore);
      window.__aslTest = { // test hook, emulators only: sign in as a made-up Google account
        signIn: (sub, name) => sdk.signInWithCredential(auth, sdk.GoogleAuthProvider.credential(JSON.stringify({ sub, email: sub + "@example.com", email_verified: true, name }))),
      };
    }
    fb = { sdk, app, auth, db };
    sdk.onAuthStateChanged(auth, async (user) => {
      remember(!!user);
      state = { user, profile: user ? await profileFor(user) : null, ready: true };
      emit();
      if (isTeacher() && state.profile?.username) syncTeacherCard().catch(() => {});
    });
    return fb;
  })());
}

// The person's profile, made on their first sign-in with a placeholder name until they choose a username.
// If Firestore isn't reachable they still count as a user ("offline", so nobody is asked to choose then).
async function profileFor(user) {
  const { sdk, db } = fb;
  const ref = sdk.doc(db, "users", user.uid);
  try {
    const snap = await sdk.getDoc(ref);
    if (snap.exists()) return snap.data();
    const p = { name: "Learner", photo: "", role: "user", createdAt: sdk.serverTimestamp() };
    await sdk.setDoc(ref, p);
    return { ...p, createdAt: null };
  } catch (e) {
    console.warn("Profile unavailable:", e?.code || e);
    return { name: "Learner", photo: "", role: "user", offline: true };
  }
}

// Signed in, but no username yet (new Google sign-ins, and accounts made before usernames existed)
export const needsUsername = () => !signingUp && !!(state.user && state.profile && !state.profile.offline && !state.profile.username);

// Is this username free (or already yours)?
export async function usernameFree(name) {
  const { sdk, db } = await firebase();
  const snap = await sdk.getDoc(sdk.doc(db, "usernames", usernameKey(name)));
  return !snap.exists() || snap.data().uid === state.user?.uid;
}

// Choose or change the username and emoji. The username is claimed in the same transaction that saves
// the profile, and the old one is let go. Throws { code: "username-taken" } if someone else has it.
export async function saveProfile(username, emoji) {
  const { sdk, db, auth } = await firebase();
  const u = auth.currentUser;
  if (!u) throw new Error("Please sign in first.");
  if (!isAvatar(emoji)) throw new Error("Choose a picture.");
  const key = usernameKey(username), old = state.profile?.username, photo = keptPhoto();
  await sdk.runTransaction(db, async (t) => {
    const ref = sdk.doc(db, "usernames", key), snap = await t.get(ref);
    if (snap.exists() && snap.data().uid !== u.uid) throw Object.assign(new Error("That username is taken."), { code: "username-taken" });
    if (!snap.exists()) t.set(ref, { uid: u.uid });
    if (old && old !== key) t.delete(sdk.doc(db, "usernames", old));
    t.update(sdk.doc(db, "users", u.uid), { name: username, username: key, emoji, photo });
  });
  await sdk.updateProfile(u, { displayName: username, photoURL: null }).catch(() => {});
  state = { ...state, profile: { ...state.profile, name: username, username: key, emoji, photo } };
  emit();
  if (isTeacher()) await syncTeacherCard().catch((e) => console.warn("Teacher card:", e?.code || e));
}

// Only a teacher's own uploaded photo is kept (an old Google picture link is dropped)
const keptPhoto = () => (/^data:image\/jpeg;base64,/.test(state.profile?.photo || "") ? state.profile.photo : "");

// Ask to be a verified teacher: an admin checks the school and approves it ("" withdraws the request)
export async function requestTeacher(school) {
  const { sdk, db, auth } = await firebase();
  const u = auth.currentUser;
  if (!u) throw new Error("Please sign in first.");
  await sdk.updateDoc(sdk.doc(db, "users", u.uid), { school });
  state = { ...state, profile: { ...state.profile, school } };
  emit();
}

// A verified teacher's photo: a small JPEG made in the browser (profile.js); "" removes it
export async function savePhoto(photo) {
  const { sdk, db, auth } = await firebase();
  const u = auth.currentUser;
  if (!u || !isTeacher()) throw new Error("Only verified teachers can add a photo.");
  await sdk.updateDoc(sdk.doc(db, "users", u.uid), { photo });
  state = { ...state, profile: { ...state.profile, photo } };
  emit();
  await syncTeacherCard();
}

// The public card students see for their teacher (teachers/{uid}): name, picture and school
async function syncTeacherCard() {
  const { sdk, db, auth } = await firebase();
  const p = state.profile || {};
  if (!auth.currentUser || !p.username) return;
  await sdk.setDoc(sdk.doc(db, "teachers", auth.currentUser.uid), { name: p.name, emoji: p.emoji || "", photo: keptPhoto(), school: p.school || "" });
}

// Read the profile again (a super admin may have just changed this person's role)
export async function refreshProfile() {
  if (!fb || !state.user) return state;
  const p = await profileFor(state.user);
  if (p.role !== state.profile?.role || p.name !== state.profile?.name || p.emoji !== state.profile?.emoji) {
    state = { ...state, profile: p };
    emit();
  }
  return state;
}

export async function signIn() {
  const { sdk, auth } = await firebase();
  const provider = new sdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    return await sdk.signInWithPopup(auth, provider);
  } catch (e) {
    if (e?.code === "auth/popup-blocked" || e?.code === "auth/operation-not-supported-in-this-environment") {
      try { sessionStorage.setItem(REDIRECT, "1"); } catch {}
      return sdk.signInWithRedirect(auth, provider);
    }
    if (e?.code === "auth/popup-closed-by-user" || e?.code === "auth/cancelled-popup-request") return null;
    throw e;
  }
}

// Email and password. A new account gets its username and picture, then a link by email to confirm the
// address. The username is checked first; if someone takes it in the meantime, they're asked again.
export async function signUpWithEmail(username, emoji, email, password) {
  const { sdk, auth } = await firebase();
  if (!(await usernameFree(username))) throw Object.assign(new Error("That username is taken."), { code: "username-taken" });
  signingUp = true; // don't ask for a username in the moment between the account and its username
  try {
    const cred = await sdk.createUserWithEmailAndPassword(auth, email, password);
    await until((st) => st.user?.uid === cred.user.uid && st.profile); // the profile is made as the account appears
    await saveProfile(username, emoji).catch((e) => console.warn("Username:", e?.code || e));
    await sdk.sendEmailVerification(cred.user).catch((e) => console.warn("Confirmation email:", e?.code || e));
    return cred;
  } finally {
    signingUp = false;
    emit(); // if the username couldn't be saved, this is when they're asked for one
  }
}

export async function logInWithEmail(email, password) {
  const { sdk, auth } = await firebase();
  return sdk.signInWithEmailAndPassword(auth, email, password);
}

export async function resetPassword(email) {
  const { sdk, auth } = await firebase();
  await sdk.sendPasswordResetEmail(auth, email);
}

// Email accounts that haven't clicked the link in their confirmation email yet
export const needsConfirm = () => !!state.user && !state.user.emailVerified && state.user.providerData.some((p) => p.providerId === "password");

export async function resendConfirm() {
  const { sdk, auth } = await firebase();
  if (auth.currentUser) await sdk.sendEmailVerification(auth.currentUser);
}

// After the link is clicked: reload the account, and refresh its token so the database rules see it too
export async function checkConfirmed() {
  const { sdk, auth } = await firebase();
  const u = auth.currentUser;
  if (!u) return false;
  await sdk.reload(u);
  if (u.emailVerified) await u.getIdToken(true);
  state = { ...state, user: u };
  emit();
  return u.emailVerified;
}

// Delete the account and everything saved with it: classes joined or taught, posts, certificate,
// progress and profile, then the sign-in itself. Firebase only deletes a sign-in made in the last few
// minutes, so we check that first (recentSignIn) and ask people to sign in again if needed.
export const recentSignIn = () => {
  const t = Date.parse(state.user?.metadata?.lastSignInTime || "");
  return !!t && Date.now() - t < 4.5 * 60 * 1000;
};
export async function deleteAccount() {
  const { sdk, db, auth } = await firebase();
  const u = auth.currentUser;
  if (!u) return;
  const uid = u.uid, none = { docs: [] };
  const del = (...path) => sdk.deleteDoc(sdk.doc(db, ...path));
  for (const c of (await sdk.getDocs(sdk.collection(db, "users", uid, "classes")).catch(() => none)).docs) {
    await del("classes", c.id, "members", uid).catch(() => {});
    await del("users", uid, "classes", c.id);
  }
  for (const c of (await sdk.getDocs(sdk.query(sdk.collection(db, "classes"), sdk.where("teacherUid", "==", uid))).catch(() => none)).docs) {
    for (const m of (await sdk.getDocs(sdk.collection(db, "classes", c.id, "members"))).docs) await del("classes", c.id, "members", m.id);
    await del("classes", c.id);
  }
  for (const p of (await sdk.getDocs(sdk.query(sdk.collection(db, "posts"), sdk.where("authorUid", "==", uid))).catch(() => none)).docs) await del("posts", p.id);
  await del("certificates", uid);
  await del("progress", uid);
  if (state.profile?.username) await del("usernames", state.profile.username).catch(() => {});
  await del("teachers", uid).catch(() => {});
  await del("users", uid);
  await sdk.deleteUser(u);
}

export async function signOut() {
  const { sdk, auth } = await firebase();
  await sdk.signOut(auth);
}

// On startup: restore a saved session (or finish a redirect sign-in) without loading Firebase for everyone else
export function initAccount() {
  if (!enabled()) return;
  let back = false;
  try { back = localStorage.getItem(FLAG) === "1" || sessionStorage.getItem(REDIRECT) === "1"; } catch {}
  if (!back) {
    state = { ...state, ready: true };
    return emit();
  }
  firebase().then(({ sdk, auth }) => {
    try { sessionStorage.removeItem(REDIRECT); } catch {}
    return sdk.getRedirectResult(auth).catch(() => null);
  }).catch((e) => {
    console.warn("Sign-in unavailable:", e);
    state = { ...state, ready: true };
    emit();
  });
}
