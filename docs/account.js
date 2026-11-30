// Signing in is optional: the course works without an account. An account is only needed to write blog
// posts, and for admins. Sign-in is with Google, or with an email address and password, through Firebase
// Authentication; each person has a profile in Firestore (users/{uid}) holding their role: "user",
// "admin" or "super" (super admin). Email accounts confirm their address before they can post.
// The Firebase SDK (vendor/firebase) only loads when someone signs in, or returns already signed in.
import { firebaseConfig, configured, emulators, EMU } from "./firebase-config.js";

const FLAG = "asl-auth"; // this browser has a signed-in session, so load the SDK on startup to restore it
const REDIRECT = "asl-auth-redirect"; // a redirect sign-in is on its way back

let fb = null, loading = null;
let state = { user: null, profile: null, ready: false };
const subs = new Set();

export const enabled = () => configured() || emulators();
export const current = () => state;
export const role = () => state.profile?.role || (state.user ? "user" : null);
export const isAdmin = () => role() === "admin" || role() === "super";
export const isSuper = () => role() === "super";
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
    });
    return fb;
  })());
}

// Google picture links can be long; a cut-off link would show a broken picture, so keep it whole or not at all
export const photoOf = (url) => (url && url.length <= 2048 ? url : "");

// The person's profile, made on their first sign-in. If Firestore isn't reachable they still count as a user.
async function profileFor(user) {
  const { sdk, db } = fb;
  const ref = sdk.doc(db, "users", user.uid);
  const name = (user.displayName || "Learner").slice(0, 80), photo = photoOf(user.photoURL);
  try {
    const snap = await sdk.getDoc(ref);
    if (snap.exists()) {
      const p = snap.data();
      if (p.name !== name || (p.photo || "") !== photo) await sdk.updateDoc(ref, { name, photo }).catch(() => {});
      return { ...p, name, photo };
    }
    const p = { name, photo, role: "user", createdAt: sdk.serverTimestamp() };
    await sdk.setDoc(ref, p);
    return { ...p, createdAt: null };
  } catch (e) {
    console.warn("Profile unavailable:", e?.code || e);
    return { name, photo, role: "user" };
  }
}

// Read the profile again (a super admin may have just changed this person's role)
export async function refreshProfile() {
  if (!fb || !state.user) return state;
  const p = await profileFor(state.user);
  if (p.role !== state.profile?.role || p.name !== state.profile?.name) {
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

// Email and password. A new account gets its name, then a link by email to confirm the address.
export async function signUpWithEmail(name, email, password) {
  const { sdk, auth } = await firebase();
  const cred = await sdk.createUserWithEmailAndPassword(auth, email, password);
  await until((st) => st.user?.uid === cred.user.uid && st.profile); // the profile is made as the account appears
  await sdk.updateProfile(cred.user, { displayName: name });
  await refreshProfile();
  await sdk.sendEmailVerification(cred.user).catch((e) => console.warn("Confirmation email:", e?.code || e));
  return cred;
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
