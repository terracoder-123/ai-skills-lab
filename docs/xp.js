// XP, daily streaks and levels. The logic at the top is pure (test.mjs checks it); the UI below only
// touches the DOM when called: the header chip, the dashboard card, flying "+XP" pops, the streak
// toast and the level-up celebration.
//
// How XP is earned (app.js decides the base amounts):
//   +10 for every quiz answer you get right that beats your best score on that lesson or challenge
//   +50 the first time you pass a lesson, +50 the first time you become Challenge champion
//   +5 for every Safe or Not round that beats your best, +30 the first time you earn the Safety star
//   +20 for a right answer in the daily challenge, +5 for a wrong one (one answer per day)
//   Daily streak: the first activity of each day adds 10 XP per streak day (up to 70)

export const TITLES = ["Curious Beginner", "Safe Explorer", "Prompt Apprentice", "Fact Checker", "Prompt Crafter", "AI Navigator", "Workflow Builder", "AI Mentor", "AI Pro", "AI Legend"];

// Total XP needed to reach level n + 1: 0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700
export const threshold = (n) => 25 * n * (n + 3);

export function levelFor(xp) {
  let n = 0;
  while (xp >= threshold(n + 1)) n++;
  return { level: n + 1, title: TITLES[Math.min(n, TITLES.length - 1)], next: TITLES[Math.min(n + 1, TITLES.length - 1)], from: threshold(n), to: threshold(n + 1), xp };
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shiftDay = (key, by) => { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d + by)); };

export const newXP = (total = 0) => ({ total, streak: 0, best: 0, last: null, days: [] });

// Record an activity worth `base` XP. The first activity of a day also extends (or restarts) the
// streak and adds its bonus. Returns the new state and what happened; never touches storage.
export function award(state, base, today = dayKey()) {
  const s = { ...newXP(), ...state, days: [...(state?.days || [])] };
  const before = levelFor(s.total).level;
  let bonus = 0, streakUp = false;
  if (s.last !== today) {
    s.streak = s.last === shiftDay(today, -1) ? s.streak + 1 : 1;
    s.best = Math.max(s.best, s.streak);
    s.last = today;
    s.days = [...s.days.filter((d) => d !== today), today].slice(-60);
    bonus = 10 * Math.min(s.streak, 7);
    streakUp = true;
  }
  const gained = Math.max(0, base) + bonus;
  s.total += gained;
  const level = levelFor(s.total);
  return { state: s, gained, bonus, streakUp, leveledUp: level.level > before, level };
}

// The streak still counts today if you were active today or yesterday
export const liveStreak = (s, today = dayKey()) => (s && (s.last === today || s.last === shiftDay(today, -1)) ? s.streak : 0);

// The last 7 days, oldest first: [{ key, label, on }]
export function week(s, today = dayKey()) {
  return Array.from({ length: 7 }, (_, i) => {
    const key = shiftDay(today, i - 6);
    const [y, m, d] = key.split("-").map(Number);
    return { key, label: "SMTWTFS"[new Date(y, m - 1, d).getDay()], on: !!s?.days?.includes(key) };
  });
}

// ---------------- UI ----------------
const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="xpF" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f97316"/><stop offset=".6" stop-color="#fbbf24"/><stop offset="1" stop-color="#fde68a"/></linearGradient></defs><path fill="url(#xpF)" d="M12.6 2.2c.5 2.6-.6 4.3-2 6-1.5 1.8-3.1 3.7-3.1 6.3a4.5 4.5 0 0 0 9 .2c0-1.8-.8-3.2-1.8-4.4.2 1.2-.3 2.3-1.2 2.9.4-3.6-1.1-7.6-.9-11z"/><path fill="#fff7d6" opacity=".85" d="M12 13.3c.9 1 1.6 2 1.6 3.2a1.6 1.6 0 0 1-3.2 0c0-1.1.7-2.1 1.6-3.2z"/></svg>';

const ring = (frac, size, stroke) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg class="xp-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" class="xp-track" stroke="rgba(148,160,255,.18)" stroke-width="${stroke}"/>
    <circle class="xp-arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#xpR)" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - frac)).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <defs><linearGradient id="xpR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs></svg>`;
};
const frac = (lv) => Math.min(1, (lv.xp - lv.from) / Math.max(1, lv.to - lv.from));

// The header chip: streak flame and a level ring. Hidden until there is something to show.
export function renderChip(s) {
  const chip = document.querySelector(".xp-chip");
  if (!chip) return;
  const lv = levelFor(s?.total || 0), streak = liveStreak(s);
  chip.hidden = !(s?.total > 0);
  chip.innerHTML = `<span class="xp-flame${streak ? "" : " out"}">${FLAME}<b>${streak}</b></span><span class="xp-lv">${ring(frac(lv), 30, 3.5)}<b>${lv.level}</b></span>`;
  chip.setAttribute("aria-label", `Level ${lv.level}, ${lv.title}: ${s?.total || 0} XP. Daily streak: ${streak} day${streak === 1 ? "" : "s"}.`);
}

// The big card on the course map
export function xpCard(s) {
  const lv = levelFor(s?.total || 0), streak = liveStreak(s);
  const toNext = lv.to - lv.xp;
  return `
  <section class="card xpcard" aria-label="Your XP and streak">
    <div class="xp-badge">${ring(frac(lv), 112, 9)}<b data-count="${lv.level}">${lv.level}</b><small>Level</small></div>
    <div class="xp-main">
      <p class="eyebrow">XP level</p>
      <h2>${lv.title}</h2>
      <div class="xp-bar" role="progressbar" aria-valuemin="${lv.from}" aria-valuemax="${lv.to}" aria-valuenow="${lv.xp}" aria-label="XP towards the next level"><i style="width:${(frac(lv) * 100).toFixed(1)}%"></i></div>
      <p class="small muted"><b data-count="${lv.xp}">${lv.xp}</b> XP · ${toNext} XP to Level ${lv.level + 1}, ${lv.next}</p>
      <a class="btn small xp-ward" href="#/kai">Kai's wardrobe <span class="arr">→</span></a>
    </div>
    <div class="xp-streak">
      <div class="xp-flame big${streak ? "" : " out"}">${FLAME}<b>${streak}</b></div>
      <span class="small muted">day streak · best ${s?.best || 0}</span>
      <ol class="week" aria-label="Active days this week">${week(s).map((d) => `<li class="${d.on ? "on" : ""}" title="${d.key}"><i></i>${d.label}</li>`).join("")}</ol>
    </div>
    <details class="xp-how"><summary>How to earn XP</summary>
      <ul>
        <li><b>+10</b> for each quiz answer that beats your best score on a lesson or the Final Challenge</li>
        <li><b>+50</b> the first time you pass a lesson, and the first time you become Challenge champion</li>
        <li><b>+5</b> for each Safe or Not round that beats your best, and <b>+30</b> for the Safety star</li>
        <li><b>+20</b> for a right answer in the daily challenge, and <b>+5</b> for having a go</li>
        <li><b>Daily streak:</b> your first activity each day adds 10 XP per streak day, up to 70</li>
      </ul>
    </details>
  </section>`;
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// "+60 XP" flies from where you earned it to the header chip
export function xpPop(r, fromEl) {
  if (!r.gained) return;
  const pop = document.createElement("div");
  pop.className = "xp-pop";
  pop.setAttribute("aria-hidden", "true");
  pop.innerHTML = `+${r.gained} XP${r.bonus ? `<small>incl. ${r.bonus} streak bonus</small>` : ""}`;
  document.body.append(pop);
  const a = fromEl?.getBoundingClientRect() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const chip = document.querySelector(".xp-chip:not([hidden])") || document.querySelector(".xp-chip");
  const b = chip?.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
  pop.style.left = x0 + "px";
  pop.style.top = y0 + "px";
  const done = () => { pop.remove(); chip?.classList.remove("bump"); void chip?.offsetWidth; chip?.classList.add("bump"); };
  if (reduced() || !b || !b.width) { setTimeout(done, 1600); return; }
  const dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
  pop.animate([
    { transform: "translate(-50%, -50%) scale(0.4)", opacity: 0 },
    { transform: "translate(-50%, calc(-50% - 46px)) scale(1.15)", opacity: 1, offset: 0.25 },
    { transform: "translate(-50%, calc(-50% - 56px)) scale(1)", opacity: 1, offset: 0.55 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.3)`, opacity: 0.2 },
  ], { duration: 1500, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }).onfinish = done;
}

// A toast at the top when the daily streak grows
export function streakToast(r) {
  if (!r.streakUp) return;
  const n = r.state.streak;
  const t = document.createElement("div");
  t.className = "streak-toast";
  t.setAttribute("role", "status");
  t.innerHTML = `<span class="xp-flame big">${FLAME}<b>${n}</b></span><div><b>${n === 1 ? "Streak started!" : `${n}-day streak!`}</b><span>${n === 1 ? "Come back tomorrow to keep it going." : `+${r.bonus} XP bonus. See you tomorrow!`}</span></div>`;
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add("on"));
  setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 600); }, 4200);
}

// Full-screen celebration when you reach a new level; extra: HTML shown above the button (new unlocks)
export function levelUp(lv, onOpen, extra = "") {
  document.querySelector(".levelup")?.remove();
  const before = document.activeElement;
  const o = document.createElement("div");
  o.className = "levelup";
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-modal", "true");
  o.setAttribute("aria-labelledby", "lu-title");
  o.innerHTML = `
    <div class="lu-rays" aria-hidden="true"></div>
    <div class="lu-card">
      <div class="lu-badge" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><linearGradient id="luG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563eb"/><stop offset=".55" stop-color="#1d4ed8"/><stop offset="1" stop-color="#0891b2"/></linearGradient></defs><path d="M60 6l47 27v54L60 114 13 87V33z" fill="url(#luG)" stroke="#93c5fd" stroke-width="2"/></svg><b>${lv.level}</b></div>
      <p class="lu-kicker">Level up!</p>
      <h2 id="lu-title">${lv.title}</h2>
      <p class="lu-text">You reached Level ${lv.level} with ${lv.xp} XP.${lv.level < 10 ? ` Next up: ${lv.next} at ${lv.to} XP.` : " That's the top level!"}</p>
      ${extra}
      <button class="btn primary big" type="button">Keep going <span class="arr">→</span></button>
    </div>`;
  document.body.append(o);
  o.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => close()));
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    o.classList.remove("on");
    removeEventListener("keydown", onKey);
    removeEventListener("hashchange", close);
    setTimeout(() => o.remove(), 450);
    if (before?.isConnected) before.focus?.();
  };
  // Escape closes; Tab moves between the dialog's own buttons and links (and never leaves it)
  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") {
      const f = [...o.querySelectorAll("a[href], button")], i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
    }
  };
  o.querySelector("button").onclick = close;
  o.onclick = (e) => { if (e.target === o) close(); };
  addEventListener("keydown", onKey);
  addEventListener("hashchange", close); // going to another page (or Back) closes it
  requestAnimationFrame(() => { o.classList.add("on"); o.querySelector("button").focus(); });
  onOpen?.();
}
