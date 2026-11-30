// Signing in is optional: the course works without an account. An account is only needed to write blog
// posts, and for admins. Sign-in is with Google through Firebase Authentication; each person has a
// profile in Firestore (users/{uid}) holding their role: "user", "admin" or "super" (super admin).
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
