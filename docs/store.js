// Progress lives in one JSON object in localStorage, in this browser only. Nothing is uploaded.
export const KEY = "asl-progress-v1";

export const progress = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} },
};
