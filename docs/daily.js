// The daily challenge: one question a day, the same for everyone on that date. Questions come from the
// lesson quizzes, the Safe or Not game and the weak-vs-strong prompt comparisons (116 in all, so the
// same one comes back about every four months). Pure logic; app.js draws the page and test.mjs checks it.
import { lessons } from "./content.js";
import { game } from "./extras.js";
import { shiftDay } from "./xp.js";

export const XP_RIGHT = 20; // a right answer
export const XP_TRY = 5; // having a go still counts towards the streak

// A seeded shuffle, so neighbouring days mix lessons and kinds of question but stay the same for everyone
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const KINDS = { quiz: "Quiz question", safe: "Safe or Not?", prompt: "Prompt pick" };

export const POOL = (() => {
  const items = [
    ...lessons.flatMap((l) => l.quiz.map((q) => ({ kind: "quiz", lesson: l.id, q: q.q, options: q.options, answer: q.answer, why: q.why }))),
    ...game.map(([text, safe, why]) => ({ kind: "safe", q: text, options: ["Safe", "Not safe"], answer: safe ? 0 : 1, why })),
    ...lessons.map((l, i) => {
      const flip = i % 2 === 1; // the strong prompt is not always the second choice
      const opts = [l.sim.bad.prompt, l.sim.good.prompt];
      return { kind: "prompt", lesson: l.id, q: "Which prompt will get the more useful answer?", options: flip ? opts.reverse() : opts, answer: flip ? 0 : 1, why: l.sim.good.note };
    }),
  ];
  const r = rng(20261129);
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
})();

// Whole days since 1 January 1970 for a local "YYYY-MM-DD" key
export const dayNum = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};

export const challengeFor = (key) => POOL[((dayNum(key) % POOL.length) + POOL.length) % POOL.length];

// state: { days: { "YYYY-MM-DD": 1 (right) | 0 (wrong) }, count, wins }. One answer per day.
export const newDaily = () => ({ days: {}, count: 0, wins: 0 });
export const answered = (state, key) => (state?.days && key in state.days ? state.days[key] : null);

export function record(state, key, ok) {
  const s = { ...newDaily(), ...state, days: { ...(state?.days || {}) } };
  if (key in s.days) return { state: s, fresh: false };
  s.days[key] = ok ? 1 : 0;
  s.days = Object.fromEntries(Object.keys(s.days).sort().slice(-60).map((k) => [k, s.days[k]]));
  s.count += 1;
  s.wins += ok ? 1 : 0;
  return { state: s, fresh: true };
}

// The last 7 days, oldest first: [{ key, label, res: 1 | 0 | null }]
export function lastWeek(state, today) {
  return Array.from({ length: 7 }, (_, i) => {
    const key = shiftDay(today, i - 6);
    const [y, m, d] = key.split("-").map(Number);
    return { key, label: "SMTWTFS"[new Date(y, m - 1, d).getDay()], res: answered(state, key) };
  });
}

// Milliseconds until the next local midnight, when a new challenge appears
export const msToNext = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;

// Daily reminders: calendar files (built by build.mjs into reminders/) and Google Calendar links
export const REMINDERS = [["0730", "Morning, 7:30 am"], ["1600", "After school, 4 pm"], ["1900", "Evening, 7 pm"]];
export function googleReminder(hm, from = new Date()) {
  const d = new Date(from.getTime() + 864e5), ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const end = String(Number(hm) + 10).padStart(4, "0");
  const q = new URLSearchParams({ action: "TEMPLATE", text: "AI Skills Lab daily challenge", details: "Today's question is waiting: https://ai-skills-lab.online/#/daily", dates: `${ymd}T${hm}00/${ymd}T${end}00`, recur: "RRULE:FREQ=DAILY" });
  return `https://calendar.google.com/calendar/render?${q}`;
}

