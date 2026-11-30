// Progress lives in one JSON object in localStorage. Signed out, nothing is uploaded; signed in, cloud.js
// also keeps a copy in the account (Firestore progress/{uid}) so it follows the learner between devices.
export const KEY = "asl-progress-v1";
export const PASS = 2 / 3; // share of quiz questions needed to pass a lesson

export const progress = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
    if (typeof dispatchEvent === "function") dispatchEvent(new Event("asl:progress"));
  },
};

export const passed = (p, id) => !!p[id] && p[id].best / p[id].total >= PASS;
export const passedCount = (p, lessons) => lessons.filter((l) => passed(p, l.id)).length;
