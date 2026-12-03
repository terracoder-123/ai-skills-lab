import { AUTHOR, AUTHOR_URL, INSTAGRAM, levels, lessons, posts, faq, kids } from "./content.js";
import { glossary, library, game, parents } from "./extras.js";
import { esc, icon, ART, cover, medal, nextWord, craftScoreHtml, scoreChart, courseChart, roundsChart, FIGS, tooltips, reveal, confetti, tellTeacher } from "./visuals.js";
import { enhance, transition, sweep, reduced } from "./fx.js";
import * as buddy from "./buddy.js";
import { award, newXP, levelFor, threshold, dayKey, renderChip, xpCard, xpPop, streakToast, levelUp } from "./xp.js";
import { KEY, progress, PASS, passed } from "./store.js";
import { initCloud, signOut as signOutSaving } from "./cloud.js";
import { XP_RIGHT, XP_TRY, KINDS, challengeFor, answered, record, lastWeek, msToNext, REMINDERS, googleReminder } from "./daily.js";
import { COLORS, ITEMS, ICONS, lookOf, wear, isWorn, unlocksBetween, nextUnlock } from "./looks.js";
import { encodeProgress, decodeProgress, merge, codeFrom, qrSvg } from "./sync.js";
import { initPWA, installState, onInstallChange, install } from "./pwa.js";
import { indexHtml, worksheetHtml, slidesFor } from "./teach.js";
import * as account from "./account.js";
import { cachedKai, fetchKai, online } from "./community.js";
import * as CU from "./community-ui.js";
import { safeBack } from "./profile.js";
import * as CL from "./classroom.js";
import { issueCertificate, getCertificate, certificatePng } from "./certificate.js";
import { count } from "./stats.js";
import { TIPS } from "./guide-tips.js";

export { esc };

const GAME_PASS = 0.85; // share of Safe or Not rounds needed for the Safety star badge
const SITE_DESC = "Free course on using AI safely and writing better prompts, from Beginner to Pro, made for Australian kids, students, parents and teachers. Lessons, quizzes, games and a prompt library.";

// ---------- pure helpers (checked by test.mjs) ----------

export { passed };

const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

// Tiny markup: paragraphs, "- " lists, "## " headings, **bold**, ~~~ prompt boxes.
export function md(src) {
  const out = [];
  let para = [], list = [], code = null;
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`), (para = []);
    if (list.length) out.push(`<ul>${list.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`), (list = []);
  };
  for (const line of src.trim().split("\n")) {
    const t = line.trim();
    if (code) {
      if (t === "~~~") {
        out.push(`<div class="prompt-box"><pre>${esc(code.join("\n").trim())}</pre><button class="copy-btn" type="button">Copy</button></div>`);
        code = null;
      } else code.push(line);
    } else if (t === "~~~") flush(), (code = []);
    else if (!t) flush();
    else if (t.startsWith("## ")) flush(), out.push(`<h2>${inline(t.slice(3))}</h2>`);
    else if (t.startsWith("- ")) { if (para.length) flush(); list.push(t.slice(2)); }
    else { if (list.length) flush(); para.push(t); }
  }
  flush();
  return out.join("");
}

const plain = (src) => src.replace(/^~~~$/gm, "").replace(/\*\*/g, "").replace(/^- /gm, "• ").replace(/\n{3,}/g, "\n\n").trim();

// Australian formats: TFN (9 digits), Medicare (10 digits), passports, mobiles and landlines, +61
const ID_LABEL = "an ID number (like a TFN, Medicare or passport number)";
const PHONE = /(?:\+61[ -]?|\b0|\(0)[2-478]\)?(?:[ -]?\d){8}\b|\+\d{1,3}[ -]?\d{6,12}\b/;
const SENSITIVE = [
  ["a password or security code", /\b(password|passcode|pwd|pin|otp|one[- ]time code|verification code|recovery code)\b\s*(is|:|=)/i],
  ["a card, account or ID number", /\b(?:\d[ -]?){12,19}\b/],
  [ID_LABEL, /\b(\d{3}[ -]?\d{3}[ -]?\d{3}|[2-6]\d{3}[ -]?\d{5}[ -]?\d|[A-Z]{1,2}\d{7})\b/],
  ["an email address", /[\w.+-]+@[\w-]+\.[\w.]+/],
  ["a phone number", PHONE],
];
const spans = (re, text) => [...text.matchAll(new RegExp(re.source, "g"))].map((m) => [m.index, m.index + m[0].length]);
export const findSensitive = (text) => {
  const phones = spans(PHONE, text);
  return SENSITIVE.filter(([label, re]) => re.test(text)
    // a TFN-looking group inside a phone number (+61 412 345 678) is just the phone number
    && (label !== ID_LABEL || spans(re, text).some(([a, b]) => !phones.some(([pa, pb]) => a >= pa && b <= pb))))
    .map(([label]) => label);
};

// [name, tip, test, minimum words]
const CHECKS = [
  ["Ask", "A clear task that starts with a verb: write, explain, list...", /\b(write|explain|summari[sz]e|list|create|give|compare|draft|plan|suggest|review|translate|rewrite|make|describe|analy[sz]e|help|teach|quiz|outline|generate|design|check|find)\b/i],
  ["Context", "Background: who it's for and what's going on", /\b(i'm|i am|my|we|our|for (a|an|my|our)|because|audience|students?|customers?|beginners?|background)\b/i, 8],
  ["Role", "A role for the AI: \"You are a...\" or \"Act as...\"", /\b(you are|act as|you're an?)\b/i],
  ["Format", "The shape of the answer: bullets, table, steps, word count", /\b(list|table|bullets?|steps?|paragraphs?|words|sentences|json|outline|email|headings?|points|captions?|format|summary)\b/i],
  ["Tone & limits", "Style or limits: simple, formal, under 100 words, avoid...", /\b(tone|friendly|formal|casual|simple|plain|professional|warm|fun|short|brief|concise|under \d+|max(imum)?|at most|no more than|avoid|don't|do not|only|exactly)\b/i],
];

export function scorePrompt(text) {
  const t = text.trim();
  const words = t ? t.split(/\s+/).length : 0;
  const checks = CHECKS.map(([name, tip, re, min = 0]) => ({ name, tip, ok: words >= min && re.test(t) }));
  return { score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100), checks, warnings: findSensitive(t), words };
}

export function buildPrompt({ context, role, ask, format, tone }) {
  const s = (x) => ((x = (x || "").trim()) && !/[.!?]$/.test(x) ? x + "." : x);
  const r = (role || "").trim();
  return [
    s(context),
    r && s(/^(you are|act as)/i.test(r) ? r : "You are " + r),
    s(ask),
    format?.trim() && s("Format: " + format.trim()),
    tone?.trim() && s("Tone and limits: " + tone.trim()),
  ].filter(Boolean).join(" ");
}

export function badges(p) {
  const level = (id) => lessons.filter((l) => l.level === id).every((l) => passed(p, l.id));
  return [
    ["First steps", "Pass your first lesson", lessons.some((l) => passed(p, l.id))],
    ["Beginner graduate", "Pass every Beginner lesson", level("beginner")],
    ["Prompt crafter", "Pass every Intermediate lesson", level("intermediate")],
    ["Results expert", "Pass every Advanced lesson", level("advanced")],
    ["AI Pro", "Pass every Pro lesson", level("pro")],
    ["Safety star", "Score 85% or more in Safe or Not", !!p._game && p._game.best / p._game.total >= GAME_PASS],
    ["Challenge champion", "Score 8 or more in the Final Challenge", (p._final?.best || 0) >= 8],
    ["On a roll", "Learn 3 days in a row", (p._xp?.best || 0) >= 3],
    ["Rising star", "Reach XP level 5", levelFor(p._xp?.total || 0).level >= 5],
    ["Daily player", "Answer 7 daily challenges", (p._daily?.count || 0) >= 7],
  ].map(([name, how, on]) => ({ name, how, on }));
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Offline "AI" tutor: scores every lesson section, glossary word and FAQ entry by shared words (rarer words count more).
const STOP = new Set("a an the is are was were be been to of and or in on for with how what why when where do does did i my me you your it its this that can could should would will about from at as by so if into than then there their they we our us im".split(" "));
const words = (s) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 5 ? w.replace(/(ing|ed)$/, "") : w))
    .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));

let INDEX;
function index() {
  if (INDEX) return INDEX;
  const docs = [
    ...faq.map((f) => ({ title: f.q, text: f.a, lesson: f.lesson })),
    ...glossary.map(([term, def]) => {
      const k = term.toLowerCase().replace(/ \(.*\)/, "");
      const l = lessons.find((x) => x.title.toLowerCase().includes(k)) ||
        lessons.find((x) => x.sections.some((s) => s.body.toLowerCase().includes(k)));
      return { title: term, text: `${term}: ${def}`, lesson: l?.id };
    }),
    ...lessons.flatMap((l) => [
      // sections first, so on a tie the more specific section wins over the lesson summary
      ...l.sections.map((s) => ({ title: `${l.title} ${s.h}`, text: s.body, lesson: l.id, head: s.h })),
      { title: l.title, text: `${l.intro}\n\n${l.takeaways.map((t) => "- " + t).join("\n")}`, lesson: l.id },
    ]),
  ];
  const df = {};
  for (const d of docs) {
    d.t = new Set(words(d.title));
    d.b = new Set(words(d.text));
    for (const w of new Set([...d.t, ...d.b])) df[w] = (df[w] || 0) + 1;
  }
  return (INDEX = { docs, df });
}

export function tutorAnswer(q) {
  const warn = findSensitive(q);
  if (warn.length)
    return { text: `Careful: that looks like ${warn.join(" and ")}. Never share that with a chatbot, including this one. Nothing you type here leaves your browser, but it's a habit worth building everywhere.`, lesson: "safe-use", warn: true };
  const { docs, df } = index();
  let best = null, top = 0;
  for (const d of docs) {
    let s = 0;
    for (const w of words(q)) {
      const idf = Math.log(1 + docs.length / (df[w] || docs.length));
      s += d.t.has(w) ? 2 * idf : d.b.has(w) ? idf : 0;
    }
    if (s > top) (best = d), (top = s);
  }
  if (!best || top < 2)
    return { text: "I'm not sure about that one. I only know what's in this course. Try asking about safe AI use, what to ask AI, prompt engineering, fact-checking, deepfakes or an AI word like \"token\"." };
  return { text: (best.head ? best.head + "\n\n" : "") + plain(best.text), lesson: best.lesson };
}

// ---------- UI ----------

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DOTS = '<span class="dots"><i></i><i></i><i></i></span>';
const fmtDate = (d) => new Date(typeof d === "string" ? d + "T00:00:00" : d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const readMins = (t) => Math.max(1, Math.round(t.split(/\s+/).length / 200));
const promptCount = library.reduce((n, c) => n + c.items.length, 0);
const quizCount = lessons.reduce((n, l) => n + l.quiz.length, 0);

const LISTEN_BTN = () => `${icon("volume", 18)} Listen to this lesson`;
const STOP_BTN = () => `${icon("stop", 18)} Stop reading`;

let viaTransition = false; // true while a View Transition animates the page change

function view(html, title, desc) {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const app = $("#app");
  app.innerHTML = subnav(location.hash) + html;
  document.title = (title ? title + " · " : "") + "AI Skills Lab";
  document.querySelector('meta[name="description"]')?.setAttribute("content", desc || SITE_DESC);
  scrollTo({ top: 0, behavior: "instant" });
  app.classList.remove("enter");
  if (!viaTransition) {
    void app.offsetWidth;
    app.classList.add("enter");
  }
  enhance(app);
}

const head = (title, lead, artKey, eyebrow) =>
  `<section class="page-head${artKey ? " with-art" : ""}"><div>${eyebrow ? `<p class="eyebrow" data-decode>${eyebrow}</p>` : ""}<h1 class="split">${title}</h1><p class="lead">${lead}</p></div>${artKey ? `<div class="head-art">${ART[artKey]}</div>` : ""}</section>`;

function bubble(box, cls) {
  const d = document.createElement("div");
  d.className = "msg " + cls;
  box.append(d);
  return d;
}

async function type(el, text, speed = 16) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return void (el.textContent = text);
  for (let i = 1; i <= text.length; i += 2) {
    if (!el.isConnected) return;
    el.textContent = text.slice(0, i);
    el.parentElement.scrollTop = el.parentElement.scrollHeight;
    await sleep(speed);
  }
  el.textContent = text;
}

async function copy(text, btn) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = "Copied!"; } catch { btn.textContent = "Copy failed"; }
  setTimeout(() => (btn.textContent = old), 1500);
}

const bar = (d, n) => `<div class="progress"><div class="meter"><i style="width:${(d / n) * 100}%"></i></div><span class="small muted">${d}/${n}</span></div>`;

// ----- Shared quiz form (lessons + final challenge) -----
const quizHtml = (qs) => `
  <form id="qform">
    ${qs.map((q, qi) => `
    <fieldset><legend>${qi + 1}. ${esc(q.q)}${q.from ? `<small class="from">From: ${esc(q.from)}</small>` : ""}</legend>
      ${q.options.map((o, oi) => `<label class="opt"><input type="radio" name="q${qi}" value="${oi}" required><span>${esc(o)}</span></label>`).join("")}
      <p class="why" hidden></p>
    </fieldset>`).join("")}
    <div class="row"><button class="btn primary" type="submit">Check answers</button><span id="qres" class="qres" role="status"></span></div>
  </form>`;

function onQuiz(qs, done) {
  $("#qform").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    let score = 0;
    e.target.querySelectorAll("fieldset").forEach((fs, qi) => {
      const q = qs[qi], ok = Number(fd.get("q" + qi)) === q.answer;
      score += ok;
      fs.className = ok ? "right" : "wrong";
      fs.querySelectorAll(".opt").forEach((lab, oi) => lab.classList.toggle("correct", oi === q.answer));
      const why = fs.querySelector(".why");
      why.hidden = false;
      why.textContent = (ok ? "Correct! " : "Not quite. ") + q.why;
    });
    done(score);
  };
}

const result = (ok, text) => {
  $("#qres").textContent = text;
  $("#qres").className = "qres " + (ok ? "ok" : "bad");
  if (ok) confetti();
};

// ----- XP, streaks and Kai's reactions -----
// Progress from before XP existed counts too: it seeds the starting total once.
const seedTotal = (p) =>
  lessons.reduce((n, l) => n + (p[l.id] ? 10 * p[l.id].best + (passed(p, l.id) ? 50 : 0) : 0), 0) +
  (p._game ? 5 * p._game.best + (p._game.best / p._game.total >= GAME_PASS ? 30 : 0) : 0) +
  (p._final ? 10 * p._final.best + (p._final.best >= 8 ? 50 : 0) : 0);
const xpOf = (p) => (p._xp ||= newXP(seedTotal(p)));

// Award XP inside a progress update (call before changing the scores, then save p)
function earn(p, base) {
  const r = award(xpOf(p), base);
  p._xp = r.state;
  return r;
}

function celebrateXP(r, fromEl) {
  renderChip(r.state);
  xpPop(r, fromEl);
  setTimeout(() => streakToast(r), 700);
  if (!r.leveledUp) return;
  // anything new in Kai's wardrobe since the level before
  const got = unlocksBetween(levelFor(r.state.total - r.gained).level, r.level.level);
  const extra = got.length ? `<div class="lu-unlock"><span class="lu-new">New for Kai</span><b>${got.map((x) => esc(x.name)).join(" + ")}</b><a class="btn small" href="#/kai">Try it on <span class="arr">→</span></a></div>` : "";
  setTimeout(() => levelUp(r.level, () => {
    confetti();
    buddy.react("celebrate", got.length ? `Level ${r.level.level}! I unlocked the ${got.at(-1).name}!` : `Level ${r.level.level}! You're a ${r.level.title} now!`, 6);
  }, extra), 1400);
}

const pick = (a) => a[(Math.random() * a.length) | 0];
const PASS_LINES = ["You passed! Brilliant work.", "Lesson passed! You're on fire.", "Nailed it! Ready for the next one?"];
const TRY_LINES = ["So close! Read the explanations, then try again.", "Good try! Check why, then have another go.", "Mistakes help you learn. Read the tips and retry!"];

// ----- Kai's settings from the admin panel (cached, so they apply at once and offline) -----
let kai = cachedKai();
const kaiLines = () => [kai.announcement, ...(kai.tips?.length ? kai.tips : TIPS)].filter(Boolean);
let heroKai = null; // the home page's Kai, while it's on screen
function applyKai(s) {
  const first = kaiLines()[0];
  kai = { ...kai, ...s };
  buddy.setEnabled(kai.buddy !== false);
  // a new opening line (newer than the saved copy): Kai says it straight away on the home page
  const now = kaiLines()[0], span = typeof document !== "undefined" && document.querySelector(".hero .guide-say span");
  if (now !== first && span?.isConnected) heroKai ? heroKai.say(now, 7.5) : (span.textContent = now);
}

// ----- Home -----
const DEMO = [
  ["Explain inflation to a 12-year-old in 3 sentences.", "Inflation means prices slowly go up over time. So the same $10 buys a little less each year. That's why grown-ups say things used to be cheaper!"],
  ["Quiz me on photosynthesis, one question at a time.", "Question 1: Which gas do plants take in from the air to make their food? Take your time, then type your answer."],
  // [question, reply, a secret to cross out once it's typed]
  ["Can you check my bank account? My password is sunshine123", "Please don't share passwords with any chatbot, including me. Change that password now, and use your bank's official app instead.", "sunshine123"],
];

async function runDemo() {
  const box = $("#demo");
  for (let i = 0; box.isConnected; i = (i + 1) % DEMO.length) {
    box.innerHTML = "";
    const u = bubble(box, "user"), [ask, , secret] = DEMO[i];
    await type(u, ask, 26);
    if (secret && u.isConnected) {
      u.innerHTML = esc(ask).replace(esc(secret), `<s class="scribble">${esc(secret)}</s><span class="sr"> (crossed out)</span>`);
      await sleep(700);
    }
    const t = bubble(box, "ai");
    t.innerHTML = DOTS;
    await sleep(900);
    await type(t, DEMO[i][1]);
    await sleep(3500);
  }
}

// The home page's words, shared with the readable copy that build.mjs writes into index.html for
// search engines and AI tools that don't run JavaScript
export const HOME = {
  tag: "Free · For kids, students and adults · No sign-up",
  lead: "I made these short lessons so you can learn what to share with AI, what to ask it, and how to check what it tells you. They're free, there's no sign-up, and Kai will help you along the way.",
  kai: "Kai explains every lesson in simple words, cheers you on when you pass a quiz, and answers your questions in Talk to Kai. Nothing you type there leaves your browser.",
  about: [
    "Most people I know use AI the same way. They type a short question, get a long answer, and then either trust all of it or none of it. Both are mistakes.",
    "So I built a place where anyone can start from zero and get properly good at this. I don't mean magic prompts that go stale every few months. I mean the habits underneath: what to share, what to ask, and when to double-check.",
    "It's free, and your progress stays on your own device unless you choose to sign in. I'd rather you spend five minutes learning something than five minutes filling in a sign-up form.",
  ],
};

export const AUDIENCE = [
  ["student", "Kids and students", "Simple words, Kai to guide you through every lesson, read-aloud and fun games."],
  ["users", "Parents and teachers", "Family rules, conversation starters, and a free worksheet and slide deck for every lesson."],
  ["briefcase", "Adults and professionals", "Prompt engineering, templates, workflows and using AI safely at work."],
];
export const RULES = [
  ["Keep secrets secret", "Never share passwords, codes, ID or bank numbers."],
  ["Check before you trust", "AI can sound sure and still be wrong."],
  ["Learn, don't copy", "Use AI to help you think, not to think for you."],
  ["Be kind and honest", "No fakes of real people. Say when AI helped."],
  ["Stop and ask", "If something feels wrong, ask a trusted adult or expert."],
];

// One Safe or Not? round to try straight away. No XP: it's a taster of the full game.
const quickQ = () => `
  <div class="quickq" id="qq">
    <p class="qq-kicker">Quick question · Is this safe?</p>
    <p class="qq-text" id="qq-text"></p>
    <div class="qq-btns"><button class="btn" type="button" data-qq="1">${icon("check", 18)} Safe</button><button class="btn" type="button" data-qq="0">${icon("x", 18)} Not safe</button></div>
    <div id="qq-fb" aria-live="polite"></div>
  </div>`;

function mountQuickQ() {
  const box = $("#qq");
  if (!box) return;
  const btns = [...box.querySelectorAll("[data-qq]")];
  let i = Math.floor(Math.random() * game.length);
  const show = () => {
    $("#qq-text").textContent = game[i][0];
    $("#qq-fb").innerHTML = "";
    btns.forEach((b) => (b.disabled = false));
  };
  btns.forEach((b) => (b.onclick = () => {
    const [, safe, why] = game[i], right = (b.dataset.qq === "1") === safe;
    btns.forEach((x) => (x.disabled = true));
    $("#qq-fb").innerHTML = `<p class="qq-fb ${right ? "ok" : "no"}"><b>${right ? "Right!" : "Not quite."}</b> It's ${safe ? "safe" : "not safe"}. ${esc(why)}</p>
      <p class="qq-more"><button type="button" id="qq-next">Try another one</button><a href="#/game">Play all ${game.length} rounds <span class="arr">→</span></a></p>`;
    $("#qq-next").onclick = () => {
      i = (i + 1 + Math.floor(Math.random() * (game.length - 1))) % game.length;
      show();
      btns[0].focus();
    };
    heroKai?.react(right ? "celebrate" : "encourage", right ? "Nice one! You got it." : "Good try! Now you know.", 4);
  }));
  show();
}

const tile = (ic, h, p) => `<div class="card tile"><div class="ic">${icon(ic)}</div><h3>${h}</h3><p>${p}</p></div>`;

function levelCard(lv, p, i) {
  const ls = lessons.filter((l) => l.level === lv.id);
  const d = ls.filter((l) => passed(p, l.id)).length;
  const go = ls.find((l) => !passed(p, l.id)) || ls[0];
  return `<a class="card lv lvl ${lv.id}" href="#/lesson/${go.id}"><i class="node" aria-hidden="true"></i>${ART[lv.id]}<span class="tag">Level ${i + 1}</span><h3>${lv.name}</h3><p>${lv.blurb}</p>${bar(d, ls.length)}</a>`;
}

const dailyDone = (p) => answered(p._daily, dayKey()) !== null;
const practiceCards = (p) => [
  ["calendar", "#/daily", "Daily challenge", `One new question every day for +${XP_RIGHT} XP. It keeps your streak going.`, dailyDone(p) ? "Done today" : ["New question today", "new"]],
  ["game", "#/game", "Safe or Not?", `Decide whether ${game.length} everyday AI situations are safe, and learn why.`, p._game && `Best: ${p._game.best}/${p._game.total}`],
  ["list", "#/library", "Prompt Library", `${promptCount} ready-made prompts for study, writing, work, creativity and family.`],
  ["wand", "#/builder", "Prompt Builder", "Build a CRAFT prompt step by step and get an instant score."],
  ["trophy", "#/final", "Final Challenge", "10 random questions from the whole course. Can you get 8?", p._final && `Best: ${p._final.best}/${p._final.total}`],
  ["book", "#/glossary", "Glossary", `${glossary.length} AI words explained in simple language.`],
].map(([ic, href, h, d, best]) => {
  const [text, cls] = Array.isArray(best) ? best : [best, "ok"];
  return `<a class="card tile link" href="${href}"><div class="ic">${icon(ic)}</div><h3>${h}</h3><p>${d}</p>${text ? `<span class="badge ${cls}">${text}</span>` : ""}</a>`;
});

const postCard = (p) =>
  `<a class="card post-card" href="#/blog/${p.slug}">${cover(p.slug)}<div class="pc-body"><span class="meta">${fmtDate(p.date)} · ${readMins(p.body)} min read</span><h3>${esc(p.title)}</h3><p>${esc(p.body.split("\n")[0].slice(0, 130))}...</p></div></a>`;

function home() {
  const p = progress.get();
  const done = lessons.filter((l) => passed(p, l.id)).length;
  const next = lessons.find((l) => !passed(p, l.id)) || lessons[0];
  const tips = lessons.flatMap((l) => l.takeaways);
  const tip = tips[Math.floor(Date.now() / 864e5) % tips.length];
  // data-core: the shape the 3D particles fly into while this section is on screen (core.js)
  view(`
  <section class="hero" data-core="sphere" data-side="hero">
    <div class="hero-copy">
      <p class="eyebrow" data-decode><span class="live"></span>${HOME.tag}</p>
      <h1 class="split">Learn to use AI <span class="grad shine">safely and well</span></h1>
      <p class="lead">${HOME.lead}</p>
      <div class="row">
        <a class="btn primary big" href="#/lesson/${next.id}">${done ? "Continue learning" : "Start learning"} <span class="arr">→</span></a>
        <a class="btn ghost big" href="#/learn">See the course</a>
      </div>
      <a class="daily-strip${dailyDone(p) ? " done" : ""}" href="#/daily"><span class="ic">${icon(dailyDone(p) ? "check" : "calendar", 20)}</span><span><b>Daily challenge</b><small>${dailyDone(p) ? "Done for today. A new one appears at midnight." : `A new question is waiting · +${XP_RIGHT} XP`}</small></span><span class="arr">→</span></a>
      ${done ? `<p class="muted small">You've passed ${done} of ${lessons.length} lessons. Keep going!</p>` : ""}
    </div>
    ${HUD()}
    ${quickQ()}
    <div class="hero-floor" aria-hidden="true"></div>
    <button class="scroll-cue" type="button" aria-label="Scroll to the next section"><i></i></button>
  </section>
  <div class="ticker" aria-hidden="true"><div class="ticker-track">${[...TOPICS, ...TOPICS].map((t) => `<span>${t}</span><i></i>`).join("")}</div></div>
  <section class="sec meet" id="meet" data-core="sphere" data-side="right">
    <div class="holo hud-frame">
      <div class="holo-bit" aria-hidden="true"><span class="kai-face"></span></div>
      <div class="chat demo" aria-label="Example AI conversations, including one where someone nearly shares a password">
        <div class="chat-head">${icon("chat", 20)} Any AI chat app <span class="muted small">example</span><span class="dot"></span></div>
        <div class="msgs" id="demo"></div>
      </div>
    </div>
    <div class="meet-copy">
      ${secHead(1, "Meet Kai", "Your friendly AI guide")}
      <p class="lead">${HOME.kai}</p>
      <div class="card tipcard"><span class="ic">${icon("spark")}</span><div><b>Kai's tip of the day</b><p>${esc(tip)}</p></div></div>
      <a class="btn" href="#/tutor">Talk to Kai <span class="arr">→</span></a>
      <a class="btn ghost ig-btn" href="${INSTAGRAM}" target="_blank" rel="noopener">${icon("instagram", 18)} Follow Kai on Instagram</a>
    </div>
  </section>
  <section class="sec about" id="about" data-core="sparkle" data-side="left">
    <div class="about-mono hud-frame" aria-hidden="true"><span>AR</span></div>
    <div class="about-copy">
      ${secHead(2, "The maker", "Hi, I'm Althaf")}
      <p class="lead">${HOME.about[0]}</p>
      ${HOME.about.slice(1).map((t) => `<p>${t}</p>`).join("")}
      <div class="about-sig"><b aria-hidden="true">Althaf</b><a href="#/blog/why-i-built-ai-skills-lab">Read why I built it <span class="arr">→</span></a></div>
    </div>
  </section>
  <section class="sec" data-core="galaxy" data-side="right">
    ${secHead(3, "Audience", "Who it's for")}
    <div class="grid3">${AUDIENCE.map(([ic, h, d]) => tile(ic, h, d)).join("")}</div>
    <p class="aud-more">Teaching a child about AI? <a href="ai-for-kids/">Start with AI for kids <span class="arr">→</span></a></p>
  </section>
  <section class="sec" data-core="shield" data-side="left">
    ${secHead(4, "Safety first", "The 5 golden rules of AI safety")}
    <ol class="rules">${RULES.map(([h, s]) => `<li>${h}<span>${s}</span></li>`).join("")}</ol>
  </section>
  <section class="sec story" data-core="shield" data-side="right">
    <div class="story-pin">
      <div class="story-copy">
        ${secHead(5, "Skills", "What you'll learn")}
        <ol class="story-steps">${STORY.map(([shape, label, ic, h, d, id], i) => `
          <li${i ? "" : ' class="on"'} data-shape="${shape}" data-label="${label}">
            <span class="story-n">${String(i + 1).padStart(2, "0")}</span>
            <span class="ic">${icon(ic)}</span>
            <h3>${h}</h3>
            <p>${d}</p>
            <a class="btn small" href="#/lesson/${id}">Start this topic <span class="arr">→</span></a>
          </li>`).join("")}
        </ol>
        <div class="story-nav" aria-hidden="true">${STORY.map(([, , , h], i) => `<span${i ? "" : ' class="on"'}>${h}</span>`).join("")}</div>
        <div class="story-progress" aria-hidden="true"><i></i></div>
      </div>
      <div class="story-stage" data-core-anchor data-core-scale="0.3" aria-hidden="true">
        <div class="stage-ring"></div>
        <span class="hud-label stage-label">Shape <b>${STORY[0][1]}</b></span>
        <span class="hud-hint">Keep scrolling</span>
      </div>
    </div>
  </section>
  <section class="sec" data-core="helix" data-side="left">
    ${secHead(6, "Levels", "Your path: Beginner to Pro")}
    <div class="path">${levels.map((lv, i) => levelCard(lv, p, i)).join("")}</div>
    ${courseChart(levels, lessons)}
  </section>
  <section class="sec" data-core="knot" data-side="right">
    ${secHead(7, "Practice", "Practise what you learn", `<a class="more" href="#/practice">All practice <span class="arr">→</span></a>`)}
    <div class="grid3">${practiceCards(p).slice(0, 3).join("")}</div>
  </section>
  <section class="sec" data-core="sphere" data-side="left">
    ${secHead(8, "Blog", "From the blog", `<a class="more" href="#/blog">All posts <span class="arr">→</span></a>`)}
    <div class="grid3">${posts.slice(0, 3).map(postCard).join("")}</div>
  </section>`);
  runDemo();
  mountQuickQ();
  $(".scroll-cue").onclick = () => $("#meet").scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
  startCore();
  startGuide();
}

// The animated guide (a WebGL puppet rig over one picture); the plain picture stays if it can't run.
// With reduced motion he is drawn still, so he still wears his wardrobe look.
async function startGuide() {
  const el = $(".guide");
  if (!el) return;
  try {
    const { mountGuide } = await import("./guide.js");
    if (el.isConnected) heroKai = mountGuide(el, { still: reduced(), tips: kaiLines }); // lines are read live, so admin changes show at once
  } catch (e) {
    console.warn("Animated guide unavailable:", e);
  }
}

// "What you'll learn" as a pinned scroll story: [3D shape, stage label, icon, title, text, first lesson]
export const STORY = [
  ["shield", "Shield", "shield", "Safe use", "What never to paste into a chat, AI scams and deepfakes to spot, and the settings to check.", "safe-use"],
  ["bubble", "Dialogue", "ask", "What to ask", "The jobs AI does well, the ones to keep for yourself, and how to study with it.", "what-to-ask"],
  ["sparkle", "Spark", "spark", "Prompt engineering", "The CRAFT formula, follow-ups, examples and step-by-step reasoning.", "craft"],
  ["helix", "Helix", "medal", "Pro skills", "Templates, structured outputs, AI at work, prompt injection and AI agents.", "templates"],
];

// The hero's HUD: rotating rings around the 3D core, status labels and the CRAFT steps in orbit
const TOPICS =["Safe AI use", "What to ask", "Prompt engineering", "Fact-checking", "Spotting deepfakes", "The CRAFT formula", "Study smarter", "AI at work", "Prompt injection", "Responsible AI"];
const ring = (cls, r, dash, extra = "") =>
  `<svg class="ring ${cls}" viewBox="0 0 400 400"><circle cx="200" cy="200" r="${r}" pathLength="360" stroke-dasharray="${dash}"/>${extra}</svg>`;
const HUD = () => `
  <div class="hero-visual" aria-hidden="true">
    <div class="orb"></div>
    <div class="radar"></div>
    ${ring("r1", 197, "0.5 2.5")}
    ${ring("r2", 182, "64 10 6 10 96 18 28 16 46 66")}
    ${ring("r3", 166, "1.5 5")}
    ${ring("r4", 150, "80 40", '<path d="M200 12v18M200 370v18M12 200h18M370 200h18"/>')}
    <span class="hud-label hl1">Core <b>online</b></span>
    <span class="hud-label hl2">Safety <b>100%</b></span>
    <span class="hud-label hl3">Mode <b>learn</b></span>
    <div class="orbit" data-orbit>${[["C", "Context"], ["R", "Role"], ["A", "Ask"], ["F", "Format"], ["T", "Tone"]].map(([l, t]) => `<span class="ochip"><b>${l}</b>${t}</span>`).join("")}</div>
    <div class="guide kai" data-cursor="Hi!">
      <div class="kai-stage"><img class="guide-img" src="assets/guide.webp" alt="" width="467" height="1140" decoding="async"></div>
      <p class="guide-say"><span>${esc(kaiLines()[0])}</span></p>
    </div>
    <span class="hud-hint">Tap the core</span>
  </div>`;

const secHead = (n, label, title, more = "") =>
  `<div class="sec-head"><p class="eyebrow" data-decode>${String(n).padStart(2, "0")} // ${label}</p><h2 class="split">${title}</h2>${more}</div>`;

// The WebGL core is loaded only on the home page, and freed when you leave it
let core = null;
async function startCore() {
  const host = $(".hero-visual");
  if (!host || reduced()) return;
  try {
    const { mountCore } = await import("./core.js");
    if (!host.isConnected) return;
    core?.destroy();
    core = mountCore({ hero: host, sections: [...document.querySelectorAll("[data-core]")] });
  } catch (e) {
    console.warn("3D core unavailable:", e);
  }
}

// ----- Course map + dashboard -----
function lessonCard(l, p) {
  const r = p[l.id], ok = passed(p, l.id);
  const status = ok ? `<span class="badge ok">Passed ${r.best}/${r.total}</span>` : r ? `<span class="badge">Best ${r.best}/${r.total}</span>` : `<span class="badge dim">${l.mins} min</span>`;
  const keys = esc([l.title, l.intro, ...l.takeaways, ...l.sections.map((s) => s.h)].join(" ").toLowerCase());
  return `<a class="card lesson-card lvl ${l.level}" data-k="${keys}" href="#/lesson/${l.id}"><span class="num">${String(lessons.indexOf(l) + 1).padStart(2, "0")}</span><span class="t">${esc(l.title)}</span>${status}</a>`;
}

function learn() {
  const p = progress.get();
  const done = lessons.filter((l) => passed(p, l.id)).length;
  const tried = lessons.filter((l) => p[l.id]);
  const avg = tried.length ? Math.round((tried.reduce((n, l) => n + p[l.id].best / p[l.id].total, 0) / tried.length) * 100) : 0;
  const next = lessons.find((l) => !passed(p, l.id));
  const b = badges(p);
  const mins = lessons.reduce((n, l) => n + l.mins, 0);
  const stat = (v, small, label) => typeof v === "number"
    ? `<div class="card stat"><b><span data-count="${v}">${v}</span><small>${small}</small></b><span>${label}</span></div>`
    : `<div class="card stat word"><b>${v}<small>${small}</small></b><span>${label}</span></div>`;
  view(`
  ${head("Course map", `Four levels, ${lessons.length} lessons, about ${mins} minutes in total. Pass each quiz with 2 out of 3 to complete a lesson.`, "intermediate", "Your progress")}
  ${xpCard(xpOf(p))}
  <div class="stats">
    ${stat(done, "/" + lessons.length, "Lessons passed")}
    ${stat(avg, "%", "Average best quiz score")}
    ${stat(next ? levels.find((v) => v.id === next.level).name : "Done!", "", "Your course stage")}
    ${stat(b.filter((x) => x.on).length, "/" + b.length, "Badges earned")}
  </div>
  <section class="card sync-card" aria-labelledby="sync-h">
    <div class="sync-ic">${icon("qr", 26)}</div>
    <div class="sync-txt"><h2 id="sync-h">Move your progress to another device</h2><p>${account.current().user ? "Your progress is saved to your account, so it follows you when you sign in on another device. You can also move it with a link or QR code." : "No account needed: your progress travels inside a link or QR code. Sign in and it's also saved to your account, on any device."}</p></div>
    <div class="row sync-btns"><button class="btn primary small" id="sync-show" type="button">Show my QR code</button><button class="btn small" id="sync-have" type="button">I have a link</button></div>
    <div class="sync-panel" id="sync-panel" hidden></div>
  </section>
  <section class="card sync-card app-card" id="app-card" aria-labelledby="app-h" hidden>
    <div class="sync-ic app-ic">${icon("download", 26)}</div>
    <div class="sync-txt"><h2 id="app-h">Use it like an app</h2><p>Install AI Skills Lab on this device. It opens in its own window, and the lessons, quizzes and Kai all work without internet.</p></div>
    <div class="row sync-btns" id="app-act"></div>
  </section>
  ${tellTeacher()}
  <h2>Your badges</h2>
  <div class="badges">${b.map((x) => `<div class="card bdg${x.on ? "" : " off"}" tabindex="0" data-tip="${esc(x.how)}">${medal(x.on)}<b>${esc(x.name)}</b><span>${x.on ? "Earned!" : esc(x.how)}</span></div>`).join("")}</div>
  <h2>Your scores</h2>
  ${scoreChart(lessons, p, passed)}
  <h2>All lessons</h2>
  <input class="input search" id="ls" type="search" placeholder="Search ${lessons.length} lessons..." aria-label="Search lessons">
  <p class="muted small" id="ls-none" hidden>No lessons match that search.</p>
  ${levels.map((lv, i) => `
  <section class="level">
    <div class="level-head"><div><h2><span class="tag lvl ${lv.id}">Level ${i + 1}</span> ${lv.name}</h2><p class="muted">${lv.blurb}</p></div>${ART[lv.id]}</div>
    <div class="lessons">${lessons.filter((l) => l.level === lv.id).map((l) => lessonCard(l, p)).join("")}</div>
  </section>`).join("")}
  <p class="center"><a class="btn${done === lessons.length ? " primary" : ""}" href="#/certificate">${done === lessons.length ? "Get your certificate" : "Certificate (unlocks at the end)"}</a></p>`, "Course map",
    `All ${lessons.length} free AI lessons from Beginner to Pro: safe AI use, what to ask, prompt engineering and more, each with a quiz.`);
  syncCard();
  appCard();
  $("#ls").oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll(".lesson-card").forEach((c) => (c.hidden = !c.dataset.k.includes(q)));
    document.querySelectorAll(".level").forEach((s) => (s.hidden = !s.querySelector(".lesson-card:not([hidden])")));
    $("#ls-none").hidden = !!document.querySelector(".lesson-card:not([hidden])");
  };
}

// ----- Move progress between devices -----
const certName = () => { try { return localStorage.getItem(KEY + "-name") || ""; } catch { return ""; } };

// A small toast at the top of the screen
function notify(title, text, ic = "check", cls = "") {
  document.querySelector(".note-toast")?.remove();
  const t = document.createElement("div");
  t.className = "streak-toast note-toast " + cls;
  t.setAttribute("role", "status");
  t.innerHTML = `<span class="nt-ic">${icon(ic, 20)}</span><div><b>${esc(title)}</b><span>${esc(text)}</span></div>`;
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add("on"));
  setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 600); }, 4600);
}

function syncCard() {
  const panel = $("#sync-panel");
  $("#sync-show").onclick = async () => {
    panel.hidden = false;
    panel.innerHTML = `<p class="muted small">Making your code...</p>`;
    try {
      const [qr, code] = await Promise.all([import("./vendor/uqr/qr.js"), encodeProgress(progress.get(), certName())]);
      const link = `${location.origin}${location.pathname}#/sync/${code}`;
      panel.innerHTML = `
        <div class="sync-out">
          <div class="qr-box">${qrSvg(qr.encode, link)}</div>
          <div>
            <ol class="sync-steps"><li>Open the camera on your other phone or tablet.</li><li>Point it at this code and open the link.</li><li>Tap <b>Add it to this device</b>.</li></ol>
            <p class="small muted">No camera? Copy the link and send it to yourself.</p>
            <div class="row"><button class="btn small" id="sync-copy" type="button">Copy link</button>${navigator.share ? `<button class="btn small" id="sync-share" type="button">Share link</button>` : ""}</div>
            <p class="small muted">The link holds your progress, so only send it to yourself.</p>
          </div>
        </div>`;
      $("#sync-copy").onclick = (e) => copy(link, e.currentTarget);
      $("#sync-share")?.addEventListener("click", () => navigator.share({ title: "My AI Skills Lab progress", url: link }).catch(() => {}));
    } catch {
      panel.innerHTML = `<p class="warn">${icon("alert", 18)}<span>This browser couldn't make the code. Try another browser, or update this one.</span></p>`;
    }
  };
  $("#sync-have").onclick = () => {
    panel.hidden = false;
    panel.innerHTML = `
      <form class="sync-paste" id="sync-form">
        <label class="field"><span>Paste the link from your other device</span><input class="input" id="sync-in" autocomplete="off" spellcheck="false" placeholder="https://.../#/sync/..."></label>
        <div class="row"><button class="btn primary small" type="submit">Continue</button><span class="small muted" id="sync-err" role="status"></span></div>
      </form>`;
    $("#sync-form").onsubmit = (e) => {
      e.preventDefault();
      const c = codeFrom($("#sync-in").value);
      if (!c) return void ($("#sync-err").textContent = "That doesn't look like a progress link. Make a new one on your other device.");
      location.hash = "#/sync/" + c;
    };
    $("#sync-in").focus();
  };
}

// ----- Install as an app -----
const IOS_STEPS = "Tap the Share button (the square with an arrow), then Add to Home Screen.";

function appCard() {
  const card = $("#app-card"), act = $("#app-act");
  const draw = (state) => {
    if (!card.isConnected) return off();
    card.hidden = state === "installed" || state === "none";
    if (state === "prompt") {
      act.innerHTML = `<button class="btn primary small" id="app-go" type="button">${icon("download", 16)} Install the app</button>`;
      $("#app-go").onclick = () => install().then((ok) => ok && notify("Installed!", "Find AI Skills Lab with your other apps.", "check"));
    } else if (state === "ios") act.innerHTML = `<p class="small app-steps">${IOS_STEPS}</p>`;
  };
  const off = onInstallChange(draw);
  draw(installState());
}

// The footer link appears only where installing is possible
function footerInstall() {
  const links = document.querySelector(".foot-links");
  if (!links) return;
  const a = document.createElement("a");
  a.href = "#/learn";
  a.className = "foot-install";
  a.textContent = "Install the app";
  a.onclick = (e) => {
    const s = installState();
    if (s === "prompt") { e.preventDefault(); install(); }
    else if (s === "ios") { e.preventDefault(); notify("Add to Home Screen", IOS_STEPS, "download", "info"); }
  };
  links.append(a);
  const show = (s) => (a.hidden = s !== "prompt" && s !== "ios");
  onInstallChange(show);
  show(installState());
}

async function syncPage(code) {
  view(`${head("Add your progress", "Progress from your other device, ready to add to this one. Nothing is lost: the better score always wins.", "", "Move progress")}
    <section class="card sync-in" id="sin" aria-live="polite"><p class="muted">Reading the link...</p></section>`, "Move progress");
  const box = $("#sin");
  let got;
  try {
    got = await decodeProgress(code);
  } catch {
    box.innerHTML = `<h2>That link didn't work</h2><p class="muted">It may have been cut short when it was copied. Make a new QR code on your other device and try again.</p><a class="btn" href="#/learn">Go to the course map</a>`;
    return;
  }
  if (!box.isConnected) return;
  const sum = (p) => ({ passed: lessons.filter((l) => passed(p, l.id)).length, xp: p._xp?.total || 0, level: levelFor(p._xp?.total || 0).level, badges: badges(p).filter((x) => x.on).length });
  const here = progress.get(), a = sum(here), b = sum(got.p), m = sum(merge(here, got.p));
  const row = (label, k) => `<tr><th scope="row">${label}</th><td>${a[k]}</td><td>${b[k]}</td><td><b>${m[k]}</b></td></tr>`;
  box.innerHTML = `
    <div class="table-wrap"><table class="sync-table">
      <thead><tr><th></th><th scope="col">This device</th><th scope="col">From the link</th><th scope="col">After adding</th></tr></thead>
      <tbody>${row("Lessons passed", "passed")}${row("XP", "xp")}${row("Level", "level")}${row("Badges", "badges")}</tbody>
    </table></div>
    <div class="row"><button class="btn primary" id="sync-go" type="button">Add it to this device</button><a class="btn" href="#/learn">Cancel</a></div>`;
  $("#sync-go").onclick = () => {
    const p = merge(progress.get(), got.p);
    progress.set(p);
    if (got.name && !certName()) try { localStorage.setItem(KEY + "-name", got.name); } catch {}
    renderChip(p._xp);
    location.replace("#/learn"); // leaves the link out of the history, so going back can't add it twice
    setTimeout(() => {
      confetti();
      notify("Progress added!", `Level ${levelFor(p._xp?.total || 0).level}, ${lessons.filter((l) => passed(p, l.id)).length} lessons passed.`);
      buddy.react("celebrate", "Welcome back! Your progress made the trip.", 5);
    }, 400);
  };
}

// ----- Kai's wardrobe -----
const WEAR_LINES = ["Looking sharp!", "Ooh, I like this one!", "How do I look?", "Very stylish, thanks!"];
const tileArt = (x) => x.slot
  ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[x.id]}</svg>`
  : `<i class="sw" style="--sw:${x.swatch}"></i>`;

function wardrobe() {
  const p = progress.get();
  const lv = levelFor(xpOf(p).total);
  let look = lookOf(p);
  const nx = nextUnlock(lv.level);
  const bust = matchMedia("(max-width: 760px)").matches; // head and shoulders on phones
  view(`
  ${head("Kai's wardrobe", "Every level unlocks something new for Kai. Pick a hoodie colour and accessories, and he wears them all over the site.", "", "Level rewards")}
  <div class="wardrobe">
    <div class="card ward-stage">
      <div class="kai ward-kai${bust ? " bust" : ""}" data-cursor="Hi!">
        <div class="kai-stage"><img class="guide-img" src="assets/guide.webp" alt="Kai, the AI Skills Lab guide" width="467" height="1140" decoding="async"></div>
        <p class="guide-say"><span>Pick something for me to wear!</span></p>
      </div>
      <p class="ward-lv"><b>Level ${lv.level}</b> ${esc(lv.title)}</p>
      <p class="small muted">${nx ? `Next unlock: <b>${esc(nx.name)}</b> at Level ${nx.level}, ${threshold(nx.level - 1) - lv.xp} XP to go.` : "You've unlocked everything. True AI Legend!"}</p>
    </div>
    <div class="ward-items">
      <h2>Hoodie colour</h2>
      <div class="ward-grid" id="wcol"></div>
      <h2>Accessories</h2>
      <div class="ward-grid" id="wacc"></div>
      <p class="muted small">Earn XP by passing lessons, playing Safe or Not and answering the <a href="#/daily">daily challenge</a>.</p>
    </div>
  </div>`, "Kai's wardrobe", "Unlock new looks for Kai, the AI Skills Lab guide, as you level up: hoodie colours, glasses, headphones and more.");

  let kai = null, G = null;
  import("./guide.js").then((m) => {
    G = m;
    const el = $(".ward-kai");
    if (el) kai = m.mountGuide(el, { view: bust ? m.VIEWS.bust : m.VIEWS.full, tips: false, still: reduced() });
  }).catch(() => {});

  const tile = (x) => {
    const locked = x.level > lv.level, on = isWorn(look, x.id);
    return `<button class="ward-tile${on ? " on" : ""}${locked ? " locked" : ""}" type="button" data-id="${x.id}" aria-pressed="${on}"${locked ? ` aria-label="${esc(x.name)}, unlocks at Level ${x.level}"` : ""}>
      <span class="wt-art">${tileArt(x)}${locked ? `<span class="wt-lock">${icon("lock", 12)}</span>` : ""}</span>
      <b>${esc(x.name)}</b><small>${locked ? `Level ${x.level}` : on ? "Wearing" : "Tap to wear"}</small></button>`;
  };
  const draw = () => {
    $("#wcol").innerHTML = COLORS.map(tile).join("");
    $("#wacc").innerHTML = ITEMS.map(tile).join("");
    document.querySelectorAll(".ward-tile").forEach((b) => (b.onclick = () => pickItem(b.dataset.id)));
  };
  const pickItem = (id) => {
    const x = [...COLORS, ...ITEMS].find((i) => i.id === id);
    if (x.level > lv.level) return kai?.react("think", `Reach Level ${x.level} to unlock the ${x.name}!`, 3.5);
    if (!x.slot && look.color === id) return;
    look = wear(look, id);
    const q = progress.get();
    q._kai = look;
    progress.set(q);
    G?.setLook(look); // every Kai on the page changes at once
    draw();
    document.querySelector(`.ward-tile[data-id="${id}"]`)?.focus();
    const on = isWorn(look, id);
    kai?.react(on ? "cheer" : "wave", on ? pick(WEAR_LINES) : `Taking off the ${x.name}.`, 2.6);
  };
  draw();
}

// ----- Lesson -----
const WIDGETS = {
  "next-word": nextWord,
  "craft-score": { html: (l) => craftScoreHtml(scorePrompt(l.sim.bad.prompt), scorePrompt(l.sim.good.prompt)) },
};

export function simBlock(sim) {
  const side = (k, label) => `
    <div class="sim-col ${k}"><div class="sim-label">${label}</div>
      <div class="msg user">${esc(sim[k].prompt)}</div>
      <div class="msg ai">${esc(sim[k].reply)}</div>
      <p class="sim-note">${esc(sim[k].note)}</p>
    </div>`;
  return `<section class="sim"><h2>See the difference</h2><p class="muted small">Simulated AI replies, written to show typical behaviour.</p><div class="sim-grid">${side("bad", "Weak prompt")}${side("good", "Strong prompt")}</div></section>`;
}

function lesson(id) {
  const l = lessons.find((x) => x.id === id);
  if (!l) return notFound();
  const i = lessons.indexOf(l), lv = levels.find((v) => v.id === l.level);
  const prev = lessons[i - 1], next = lessons[i + 1];
  const canSpeak = "speechSynthesis" in window;
  const W = WIDGETS[l.widget];
  const p0 = progress.get();
  const toc = `<aside class="toc card" aria-label="Course contents"><b>Course contents</b>${levels.map((v) => `
    <p class="toc-lv"><span class="tag lvl ${v.id}">${v.name}</span></p>
    ${lessons.filter((x) => x.level === v.id).map((x) => `<a class="${x.id === l.id ? "cur" : ""}" href="#/lesson/${x.id}"><span class="st${passed(p0, x.id) ? " ok" : ""}">${passed(p0, x.id) ? icon("check", 11) : ""}</span>${esc(x.title)}</a>`).join("")}`).join("")}
  </aside>`;
  view(`
  <div class="lesson-layout">
  <article class="lesson">
    <div class="lesson-head">
      <div>
        <p class="crumb"><a href="#/learn">Course</a> <span class="tag lvl ${l.level}">${lv.name}</span> Lesson ${i + 1} of ${lessons.length} · ${l.mins} min</p>
        <h1>${esc(l.title)}</h1>
        <p class="lead">${esc(l.intro)}</p>
        ${canSpeak ? `<button class="btn small" id="listen" type="button">${LISTEN_BTN()}</button>` : ""}
      </div>
      ${ART[l.level]}
    </div>
    ${kids[l.id] ? `<aside class="kids"><span class="kai-face" aria-hidden="true"></span><div><b>Kai says, in simple words</b><p>${esc(kids[l.id])}</p></div></aside>` : ""}
    ${l.sections.map((s) => `<section><h2>${esc(s.h)}</h2>${md(s.body)}${FIGS[l.id + "|" + s.h]?.() || ""}</section>`).join("")}
    ${W ? W.html(l) : ""}
    ${simBlock(l.sim)}
    <aside class="callout try"><strong>Try it</strong><p>${esc(l.tryIt)}</p><a class="btn small" href="#/builder">Open Prompt Builder</a></aside>
    <aside class="callout"><strong>Remember</strong><ul>${l.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></aside>
    <section class="quiz"><h2>Quiz</h2>${quizHtml(l.quiz)}</section>
    <nav class="pager">
      ${prev ? `<a class="btn" href="#/lesson/${prev.id}">← ${esc(prev.title)}</a>` : "<span></span>"}
      ${next ? `<a class="btn" href="#/lesson/${next.id}">${esc(next.title)} →</a>` : `<a class="btn primary" href="#/certificate">Certificate →</a>`}
    </nav>
  </article>
  ${toc}
  </div>`, l.title, l.intro);

  if (canSpeak) $("#listen").onclick = (e) => {
    const b = e.currentTarget;
    if (speechSynthesis.speaking) return speechSynthesis.cancel();
    const text = [l.title, kids[l.id] && "In simple words. " + kids[l.id], l.intro, ...l.sections.map((s) => s.h + ". " + plain(s.body)), "Remember. " + l.takeaways.join(" ")]
      .filter(Boolean).join("\n\n").replace(/[•~]/g, "");
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.lang = "en-GB";
    u.onboundary = buddy.word; // Kai's mouth follows the words
    u.onend = u.onerror = () => { b.innerHTML = LISTEN_BTN(); buddy.talkAlong(false); };
    speechSynthesis.speak(u);
    buddy.talkAlong(true, "I'll read this lesson with you!");
    b.innerHTML = STOP_BTN();
  };
  W?.mount?.();
  onQuiz(l.quiz, (score) => {
    const p = progress.get();
    xpOf(p); // before the new score, so earlier progress seeds XP correctly
    const prev = p[l.id]?.best || 0, wasPassed = passed(p, l.id);
    p[l.id] = { best: Math.max(prev, score), total: l.quiz.length };
    const ok = score / l.quiz.length >= PASS;
    const r = earn(p, 10 * Math.max(0, score - prev) + (ok && !wasPassed ? 50 : 0));
    progress.set(p);
    count(`quiz:${l.id}`);
    if (ok) count(`pass:${l.id}`);
    result(ok, `${score}/${l.quiz.length} · ${ok ? "Lesson passed! Great work." : "Read the explanations and try again."}`);
    celebrateXP(r, $("#qres"));
    buddy.react(ok ? "celebrate" : "encourage", ok ? pick(PASS_LINES) : `${score} out of ${l.quiz.length}. ${pick(TRY_LINES)}`, 5);
    const st = $(".toc a.cur .st");
    if (ok && st) st.className = "st ok", (st.innerHTML = icon("check", 11));
    if (ok && !$("#nextcta"))
      $("#qform .row").insertAdjacentHTML("beforeend", next
        ? `<a class="btn small" id="nextcta" href="#/lesson/${next.id}">Next lesson: ${esc(next.title)} →</a>`
        : `<a class="btn small" id="nextcta" href="#/certificate">Get your certificate →</a>`);
  });
}

// ----- Practice area -----
function practice() {
  view(`${head("Practice", "Games, tools and challenges that turn what you've learned into real skills.", "practice", "Games and tools")}<div class="grid3">${practiceCards(progress.get()).join("")}</div>`, "Practice");
}

// ----- Daily challenge -----
const fmtDay = (key) => new Date(key + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const clock = (ms) => [36e5, 6e4, 1e3].map((u, i) => String(Math.floor(ms / u) % (i ? 60 : 100)).padStart(2, "0")).join(":");
const DAILY_WIN = ["Correct! See you tomorrow for the next one.", "You got it! Your daily XP is in.", "Spot on! Come back tomorrow."];

function dailyPage() {
  const today = dayKey(), c = challengeFor(today);
  const l = c.lesson && lessons.find((x) => x.id === c.lesson);
  const opt = (o, i) => c.kind === "safe"
    ? `${icon(i ? "x" : "check", 20)}<span>${esc(o)}</span>`
    : `<b class="key">${"ABCD"[i]}</b><span${c.kind === "prompt" ? ' class="dp"' : ""}>${esc(o)}</span>`;
  view(`
  ${head("Daily challenge", `One quick question every day, the same for everyone. Answer it for +${XP_RIGHT} XP and keep your streak going.`, "practice", "New every day")}
  <section class="card daily" id="daily">
    <div class="daily-top"><span class="tag">${KINDS[c.kind]}</span><span class="daily-date">${fmtDay(today)}</span><span class="daily-xp">+${XP_RIGHT} XP</span></div>
    <p class="daily-q">${esc(c.q)}</p>
    ${l ? `<p class="from">From the lesson: ${esc(l.title)}</p>` : ""}
    <div class="daily-opts ${c.kind}">${c.options.map((o, i) => `<button class="btn daily-opt" type="button" data-i="${i}">${opt(o, i)}</button>`).join("")}</div>
    <div id="dfb" role="status"></div>
  </section>
  <section class="daily-log">
    <h2>Your week</h2>
    <ol class="dweek" id="dweek" aria-label="Daily challenges this week"></ol>
    <p class="muted small" id="dtotal"></p>
  </section>
  <section class="card remind">
    <h2>${icon("calendar", 20)} Get a daily reminder</h2>
    <p>Add the daily challenge to your calendar, and your phone will remind you at the same time every day. No sign-up, and you can delete it any time.</p>
    <div class="remind-opts">${REMINDERS.map(([hm, label]) => `<div class="remind-opt"><b>${label}</b><div class="row"><a class="btn small primary" href="reminders/daily-${hm}.ics">Add to calendar</a><a class="btn small" href="${esc(googleReminder(hm))}" target="_blank" rel="noopener">Google Calendar</a></div></div>`).join("")}</div>
  </section>`, "Daily challenge", "A new AI safety or prompting question every day. Answer it to earn bonus XP and keep your learning streak going.");

  const box = $("#daily");
  const log = () => {
    const d = progress.get()._daily;
    $("#dweek").innerHTML = lastWeek(d, today).map((x) => `<li class="${x.res === 1 ? "win" : x.res === 0 ? "miss" : ""}${x.key === today ? " today" : ""}" title="${x.key}"><i>${x.res === 1 ? icon("check", 13) : x.res === 0 ? icon("x", 13) : ""}</i>${x.label}</li>`).join("");
    const n = d?.count || 0;
    $("#dtotal").textContent = `${n} challenge${n === 1 ? "" : "s"} answered, ${d?.wins || 0} right. ${n >= 7 ? "You've earned the Daily player badge!" : `Answer ${7 - n} more to earn the Daily player badge.`}`;
  };
  const show = (picked) => {
    const res = answered(progress.get()._daily, today);
    box.classList.add("done");
    box.querySelectorAll(".daily-opt").forEach((b, i) => {
      b.disabled = true;
      b.classList.toggle("right", i === c.answer);
      b.classList.toggle("wrong", i === picked && i !== c.answer);
    });
    $("#dfb").innerHTML = `<div class="feedback ${res ? "ok" : "no"}"><b>${res ? "Correct!" : "Not quite."}</b> ${esc(c.why)}</div>
      <div class="row between daily-next"><span class="muted small">${icon("clock", 16)} Next challenge in <b id="dclock">${clock(msToNext())}</b></span>${l ? `<a class="btn small" href="#/lesson/${l.id}">Open the lesson <span class="arr">→</span></a>` : `<a class="btn small" href="#/game">Play Safe or Not? <span class="arr">→</span></a>`}</div>`;
    const iv = setInterval(() => {
      const el = document.getElementById("dclock");
      if (!el) return clearInterval(iv);
      const ms = msToNext();
      el.textContent = clock(ms);
      if (ms < 1500) { clearInterval(iv); setTimeout(() => location.hash === "#/daily" && render(), 2000); }
    }, 1000);
    log();
  };
  const answer = (i) => {
    const ok = i === c.answer;
    const p = progress.get();
    xpOf(p);
    const rec = record(p._daily, today, ok);
    if (!rec.fresh) return show(null); // answered in another tab
    p._daily = rec.state;
    const r = earn(p, ok ? XP_RIGHT : XP_TRY);
    progress.set(p);
    show(i);
    if (ok) confetti();
    celebrateXP(r, $("#dfb .feedback"));
    count("daily-answer");
    buddy.react(ok ? "celebrate" : "encourage", ok ? pick(DAILY_WIN) : "Good try! Read why, then come back tomorrow.", 5);
  };
  box.querySelectorAll(".daily-opt").forEach((b) => (b.onclick = () => answer(Number(b.dataset.i))));
  answered(progress.get()._daily, today) === null ? log() : show(null);
}

function playGame() {
  const order = shuffle(game.map((_, i) => i));
  let i = 0, score = 0;
  const results = [];
  view(`${head("Safe or Not?", "Read each situation and decide: is it safe? You'll find out why after every answer.", "practice", "Mini game")}<div class="game card" id="g"></div>`, "Safe or Not?", "A quick game: decide whether everyday AI situations are safe, and learn why after every answer.");
  const box = $("#g");
  const show = () => {
    if (i === order.length) return end();
    box.innerHTML = `
      <div class="row between small muted"><span>Situation ${i + 1} of ${order.length}</span><span>Score: ${score}</span></div>
      <div class="meter"><i style="width:${(i / order.length) * 100}%"></i></div>
      <p class="situation">${esc(game[order[i]][0])}</p>
      <div class="choices"><button class="btn choice safe" data-a="1" type="button">${icon("check", 20)} Safe</button><button class="btn choice unsafe" data-a="0" type="button">${icon("x", 20)} Not safe</button></div>
      <div id="fb" role="status"></div>`;
    box.querySelectorAll(".choice").forEach((b) => (b.onclick = () => answer(b.dataset.a === "1")));
  };
  const answer = (said) => {
    const [, safe, why] = game[order[i]];
    const ok = said === safe;
    score += ok;
    results.push({ text: game[order[i]][0], safe, ok });
    box.querySelectorAll(".choice").forEach((b) => (b.disabled = true));
    $("#fb").innerHTML = `<div class="feedback ${ok ? "ok" : "no"}"><b>${ok ? "Correct!" : "Not quite."}</b> It's ${safe ? "safe" : "not safe"}. ${esc(why)}</div>
      <button class="btn primary" id="next" type="button">${i + 1 === order.length ? "See my score" : "Next"} →</button>`;
    $("#next").onclick = () => { i++; show(); };
    $("#next").focus();
    buddy.react(ok ? "cheer" : "think", ok ? pick(["Correct!", "Nice one!", "You got it!", "Spot on!"]) : "Hmm, not quite. Read why below.", ok ? 2 : 2.8);
  };
  const end = () => {
    const need = Math.ceil(order.length * GAME_PASS);
    const p = progress.get();
    xpOf(p);
    const prev = p._game?.best || 0, hadStar = !!p._game && p._game.best / p._game.total >= GAME_PASS;
    p._game = { best: Math.max(prev, score), total: order.length };
    const r = earn(p, 5 * Math.max(0, score - prev) + (score >= need && !hadStar ? 30 : 0));
    progress.set(p);
    const stars = score >= order.length * 0.9 ? 3 : score >= order.length * 0.7 ? 2 : 1;
    box.innerHTML = `<div class="center">
      <div class="stars" role="img" aria-label="${stars} out of 3 stars">${[0, 1, 2].map((n) => icon("star", 40, n < stars ? "on" : "off")).join("")}</div>
      <h2>You scored ${score} out of ${order.length}</h2>
      <p class="lead">${score >= need ? "Amazing! You earned the Safety star badge." : `Good try! Read the explanations and play again. Score ${need} or more to earn the Safety star badge.`}</p>
      ${roundsChart(results)}
      <div class="row center"><button class="btn primary" id="again" type="button">Play again</button><a class="btn" href="#/learn">See my badges</a></div></div>`;
    $("#again").onclick = playGame;
    if (score >= need) confetti();
    celebrateXP(r, box.querySelector("h2"));
    buddy.react(score >= need ? "celebrate" : "encourage", score >= need ? `Safety star! ${score} out of ${order.length}!` : `${score} out of ${order.length}. Play again to beat it!`, 5);
  };
  show();
}

function finalChallenge() {
  const qs = shuffle(lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, from: l.title })))).slice(0, 10);
  view(`${head("Final Challenge", "10 random questions from across the whole course. Score 8 or more to earn the Challenge champion badge.", "advanced", "The whole course")}
    <div class="lesson quiz">${quizHtml(qs)}<p class="center"><button class="btn" id="fresh" type="button">Try 10 new questions</button></p></div>`, "Final Challenge");
  $("#fresh").onclick = finalChallenge;
  onQuiz(qs, (score) => {
    const p = progress.get();
    xpOf(p);
    const prev = p._final?.best || 0, wasChamp = prev >= 8;
    p._final = { best: Math.max(prev, score), total: qs.length };
    const r = earn(p, 10 * Math.max(0, score - prev) + (score >= 8 && !wasChamp ? 50 : 0));
    progress.set(p);
    result(score >= 8, `${score}/${qs.length} · ${score >= 8 ? "Challenge champion! Badge earned." : "So close. Try a new set of questions."}`);
    celebrateXP(r, $("#qres"));
    buddy.react(score >= 8 ? "celebrate" : "encourage", score >= 8 ? "Challenge champion! You really know this." : `${score} out of 10. ${pick(TRY_LINES)}`, 5);
  });
}

function libraryPage() {
  view(`${head("Prompt Library", `${promptCount} ready-made prompts. Copy one, replace the [BRACKETS] with your own details, and paste it into any AI tool.`, "intermediate", "Copy · Fill · Paste")}
    <aside class="callout"><strong>Safety reminder</strong><p>Never put passwords, ID numbers or other people's private details into the brackets.</p></aside>
    <div class="chips flat" id="cats"><button class="chip on" data-c="" type="button">All</button>${library.map((c) => `<button class="chip" data-c="${esc(c.cat)}" type="button">${esc(c.cat)}</button>`).join("")}</div>
    <div id="lib"></div>`, "Prompt Library", `${promptCount} free, copy-ready AI prompts for study, writing, work, research and family, with [BLANKS] to fill in.`);
  const draw = (cat) => {
    $("#lib").innerHTML = library.filter((c) => !cat || c.cat === cat).map((c) => `
      <h2>${esc(c.cat)}</h2>
      <div class="grid3">${c.items.map(([t, pr]) => `<div class="card lib-card"><h3>${esc(t)}</h3><div class="prompt-box"><pre>${esc(pr)}</pre><button class="copy-btn" type="button">Copy</button></div></div>`).join("")}</div>`).join("");
    reveal($("#lib"));
  };
  document.querySelectorAll("#cats .chip").forEach((b) => (b.onclick = () => {
    document.querySelectorAll("#cats .chip").forEach((x) => x.classList.toggle("on", x === b));
    draw(b.dataset.c);
  }));
  draw("");
}

function glossaryPage() {
  view(`${head("AI glossary", `${glossary.length} AI words explained in simple language, for every age.`, "beginner", "Word bank")}
    <input class="input search" id="gq" type="search" placeholder="Search for a word..." aria-label="Search the glossary">
    <dl class="gloss" id="gl"></dl>`, "Glossary", `${glossary.length} AI words explained in simple language: prompt, hallucination, deepfake, prompt injection and more.`);
  const draw = (q = "") => {
    const s = q.toLowerCase();
    $("#gl").innerHTML = glossary.filter(([t, d]) => (t + " " + d).toLowerCase().includes(s))
      .map(([t, d]) => `<div class="card"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("") || `<p class="muted">No words match that search.</p>`;
  };
  $("#gq").oninput = (e) => draw(e.target.value);
  draw();
}

// ----- Prompt Builder -----
const FIELDS = [
  ["context", "Context", "who it's for, what's going on", "I run a small home bakery and want more weekend orders"],
  ["role", "Role", "who the AI should act as", "a social media marketer"],
  ["ask", "Ask", "the task, starting with a verb", "Write 3 Instagram captions for our new chocolate cake"],
  ["format", "Format", "the shape of the answer", "each under 40 words with 2 hashtags"],
  ["tone", "Tone & limits", "style and boundaries", "warm and fun, at most one emoji"],
];

function checkHtml(r) {
  if (!r.words) return `<p class="muted small">Your prompt score will show here.</p>`;
  return `
    <div class="score"><div class="meter"><i style="width:${r.score}%"></i></div><b>${r.score}/100</b></div>
    ${r.warnings.length ? `<p class="warn">${icon("alert", 18)}<span>This looks like it contains ${r.warnings.join(", ")}. Remove it before you send this to any AI.</span></p>` : ""}
    <ul class="checks">${r.checks.map((c) => `<li class="${c.ok ? "ok" : ""}">${icon(c.ok ? "check" : "circle", 16)} <b>${c.name}</b><span>${esc(c.tip)}</span></li>`).join("")}</ul>`;
}

function builder() {
  view(`
  ${head("Prompt Builder", "Fill in the CRAFT parts and your prompt builds itself. Copy it into any AI tool. The checker scores your prompt and warns you about private data.", "intermediate", "Build a prompt")}
  <div class="builder">
    <form class="card" id="bform">
      ${FIELDS.map(([k, label, hint]) => `<label class="field"><span><b>${label[0]}</b>${label.slice(1)} <small>${hint}</small></span><textarea name="${k}" rows="2"></textarea></label>`).join("")}
      <div class="row"><button type="button" class="btn small" id="ex">Load example</button><button type="reset" class="btn small ghost">Clear</button></div>
    </form>
    <div class="card">
      <label class="field"><span>Your prompt <small>edit freely, or paste any prompt to check it</small></span><textarea id="prompt" rows="8" placeholder="Start typing in the CRAFT fields..."></textarea></label>
      <button class="btn primary small" id="copy" type="button">Copy prompt</button>
      <div id="check"></div>
    </div>
  </div>`, "Prompt Builder");
  const form = $("#bform"), out = $("#prompt");
  const check = () => ($("#check").innerHTML = checkHtml(scorePrompt(out.value)));
  const sync = () => { out.value = buildPrompt(Object.fromEntries(new FormData(form))); check(); };
  form.oninput = sync;
  form.onreset = () => setTimeout(sync);
  out.oninput = check;
  $("#ex").onclick = () => { FIELDS.forEach(([k, , , ex]) => (form.elements[k].value = ex)); sync(); };
  $("#copy").onclick = (e) => copy(out.value, e.currentTarget);
  check();
}

// ----- Talk to Kai: the offline AI tutor -----
const SUGGEST = ["What should I never share with AI?", "How do I write a good prompt?", "What is a hallucination?", "How do I spot a deepfake?", "What is a token?", "Can AI help with homework?"];
const chat = []; // kept while the tab is open

async function addMsg(box, m, animate) {
  const el = bubble(box, m.who === "user" ? "user" : "ai" + (m.warn ? " warn" : ""));
  if (animate) await type(el, m.text, 8);
  else el.textContent = m.text;
  const l = m.lesson && lessons.find((x) => x.id === m.lesson);
  if (l && el.isConnected) {
    const a = document.createElement("a");
    a.className = "msg-link";
    a.href = "#/lesson/" + l.id;
    a.textContent = "Open lesson: " + l.title + " →";
    el.append(a);
  }
  box.scrollTop = box.scrollHeight;
}

const VOICE_KEY = KEY + "-voice";

function tutor() {
  const canVoice = "speechSynthesis" in window;
  let voiceOn = false;
  try { voiceOn = canVoice && localStorage.getItem(VOICE_KEY) === "1"; } catch {}
  view(`
  ${head("Talk to Kai", "Ask anything about using AI safely, what to ask, prompt engineering, or any AI word you don't know.", "", "Offline assistant")}
  <div class="tutor-wrap">
    <aside class="tutor-kai card">
      <div class="kai tutor-face" data-cursor="Hi!">
        <div class="kai-stage"><img class="guide-img" src="assets/guide.webp" alt="" width="467" height="1140" decoding="async"></div>
        <p class="guide-say"><span>Hi, I'm Kai! Ask me anything about using AI safely.</span></p>
      </div>
      <div class="tutor-id"><b>Kai</b><span>Your AI Skills Lab tutor</span></div>
      ${canVoice ? `<button class="btn small voice" id="voice" type="button" aria-pressed="${voiceOn}">${icon("volume", 16)}<span>Read answers aloud</span></button>` : ""}
    </aside>
    <div class="chat tutor">
      <div class="chat-head"><span class="kai-face" aria-hidden="true"></span> Kai, your AI Skills Lab tutor <span class="muted small">offline · runs in your browser</span><span class="dot"></span></div>
      <div class="msgs" id="msgs" aria-live="polite"></div>
      <div class="chips">${SUGGEST.map((s) => `<button class="chip" type="button">${esc(s)}</button>`).join("")}</div>
      <form id="ask" class="ask"><input id="q" autocomplete="off" maxlength="300" placeholder="Ask about safe AI use or prompting..." aria-label="Your question"><button class="btn primary">Send</button></form>
      <p class="muted small note">Nothing you type is sent anywhere. Answers come from this course.</p>
    </div>
  </div>`, "Talk to Kai");
  // Kai, the avatar: he talks while an answer types out, or along with the voice when it is on
  let rig = null; // the animated Kai on this page (not his admin settings, which are `kai`)
  const face = $(".tutor-face");
  import("./guide.js").then((m) => { if (face.isConnected) rig = m.mountGuide(face, { view: m.VIEWS.bust, tips: false, still: reduced() }); }).catch(() => {});
  const speakAnswer = (text) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.onboundary = () => rig?.word();
    u.onend = u.onerror = () => rig?.talk(false);
    speechSynthesis.speak(u);
    rig?.talk(true);
  };
  if (canVoice) $("#voice").onclick = (e) => {
    voiceOn = !voiceOn;
    e.currentTarget.setAttribute("aria-pressed", voiceOn);
    try { localStorage.setItem(VOICE_KEY, voiceOn ? "1" : "0"); } catch {}
    if (!voiceOn) speechSynthesis.cancel();
    else rig?.react("wave", "I'll read my answers out loud.", 3);
  };
  const box = $("#msgs");
  if (!chat.length) chat.push({ who: "ai", text: kai.greeting || faq[0].a });
  chat.forEach((m) => addMsg(box, m, false));
  const send = async (q) => {
    if (!(q = q.trim())) return;
    const u = { who: "user", text: q };
    chat.push(u);
    addMsg(box, u, false);
    const t = bubble(box, "ai");
    t.innerHTML = DOTS;
    box.scrollTop = box.scrollHeight;
    rig?.quiet();
    rig?.react("think");
    await sleep(700);
    t.remove();
    const a = { who: "ai", ...tutorAnswer(q) };
    chat.push(a);
    if (voiceOn) speakAnswer(a.text);
    else rig?.talkFor(Math.min(5, 0.6 + a.text.length / 70));
    addMsg(box, a, true);
  };
  $("#ask").onsubmit = (e) => { e.preventDefault(); send($("#q").value); $("#q").value = ""; };
  document.querySelectorAll(".chip").forEach((c) => (c.onclick = () => send(c.textContent)));
}

// ----- Blog -----
function blog() {
  view(`${head("Blog", `Short, honest notes on using AI well, by <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a>${online() ? ", and posts from the community" : ""}.`, "", "Notes and ideas")}<div class="grid3">${posts.map(postCard).join("")}</div>
    <section class="community" id="community"></section>`, "Blog");
  CU.communitySection(pageUI, $("#community"));
}

function post(slug) {
  const p = posts.find((x) => x.slug === slug);
  if (!p) return notFound();
  view(`
  <article class="post">
    <p class="crumb"><a href="#/blog">← All posts</a></p>
    <h1>${esc(p.title)}</h1>
    <div class="byline"><span class="avatar">AR</span><span>By <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a> · ${fmtDate(p.date)} · ${readMins(p.body)} min read</span></div>
    ${cover(p.slug)}
    ${md(p.body)}
    <aside class="callout try"><strong>Want to practise?</strong><p>The free course goes from Beginner to Pro, with a quiz in every lesson.</p><a class="btn small" href="#/learn">Open the course</a></aside>
  </article>`, p.title, p.body.split("\n")[0].slice(0, 155));
}

// ----- Parents (teachers have their own tab: the teacher pack, classes and For schools) -----
function parentsPage() {
  view(`${head(parents.title, parents.lead, "family", "Parents and carers")}
    <a class="card teach-promo no-print" href="ai-for-kids/"><span class="sync-ic">${icon("star", 26)}</span><span><b>AI for kids</b><small>Where to start with a child: what AI is in simple words, the 5 golden rules, the Beginner lessons and a game to play together.</small></span><span class="arr">→</span></a>
    <article class="lesson doc">${md(parents.body)}<p class="no-print"><button class="btn" id="pp" type="button">Print this page</button></p></article>
    <div class="no-print">${tellTeacher()}</div>`, "For parents", parents.lead);
  $("#pp").onclick = () => print();
}

// ----- Teacher pack: worksheets and slides -----
const SITE_HOST = "ai-skills-lab.online";

function teachIndex() {
  view(`${indexHtml(head)}<a class="card teach-promo" href="#/class"><span><b>Classroom mode</b><small>Start a class, share a code, and see each student's lessons passed, XP and last activity. Free.</small></span><span class="arr">→</span></a>`, "Teacher pack", `Free printable AI safety worksheets and classroom slides for all ${lessons.length} lessons, with answer keys. No sign-up.`);
}

function worksheet(id) {
  const l = lessons.find((x) => x.id === id);
  if (!l) return notFound();
  view(worksheetHtml(l, SITE_HOST), `Worksheet: ${l.title}`, `A free printable worksheet for the lesson "${l.title}": a quiz, a prompt activity, discussion questions and an answer key.`);
  $("#ws-print").onclick = () => print();
}

function slidesPage(id) {
  const l = lessons.find((x) => x.id === id);
  if (!l) return notFound();
  const S = slidesFor(l, md);
  view(`
  <div class="deck" id="deck" role="region" aria-roledescription="slide deck" aria-label="Slides: ${esc(l.title)}">
    <div class="deck-stage" id="d-stage">${S.map((s, n) => `<section class="slide ${s.cls}" data-reveal="${!!s.reveal}" aria-label="Slide ${n + 1} of ${S.length}"${n ? " hidden" : ""}><div class="slide-in">${s.html}</div></section>`).join("")}</div>
    <div class="deck-bar">
      <a class="btn small ghost" href="#/teach" aria-label="Close the slides">${icon("x", 16)}</a>
      <span class="deck-title">${esc(l.title)}</span>
      <button class="btn small primary" id="d-reveal" type="button" hidden>Reveal</button>
      <button class="btn small ghost" id="d-prev" type="button" aria-label="Previous slide">←</button>
      <span class="deck-n" id="d-n" aria-live="polite"></span>
      <button class="btn small ghost" id="d-next" type="button" aria-label="Next slide">→</button>
      <button class="btn small ghost d-wide" id="d-full" type="button">Full screen</button>
      <button class="btn small ghost d-wide" id="d-print" type="button">${icon("print", 16)} Print</button>
    </div>
    <div class="deck-progress" aria-hidden="true"><i id="d-bar"></i></div>
  </div>`, `Slides: ${l.title}`, `Free classroom slides for the AI lesson "${l.title}", with quiz questions to reveal and discussion questions.`);
  document.body.classList.add("deck-on");
  const deck = $("#deck"), slides = [...deck.querySelectorAll(".slide")];
  let at = 0;
  // shrink the text on a slide until it fits the screen
  const fit = (s) => {
    const inner = s.querySelector(".slide-in");
    let k = 1;
    inner.style.setProperty("--k", k);
    while (inner.scrollHeight > s.clientHeight - 8 && k > 0.5) inner.style.setProperty("--k", (k -= 0.05).toFixed(2));
  };
  const go = (n) => {
    at = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, k) => (s.hidden = k !== at));
    const s = slides[at];
    fit(s);
    $("#d-n").textContent = `${at + 1} / ${slides.length}`;
    $("#d-bar").style.width = ((at + 1) / slides.length) * 100 + "%";
    $("#d-reveal").hidden = s.dataset.reveal !== "true" || s.classList.contains("shown");
    $("#d-prev").disabled = at === 0;
    $("#d-next").disabled = at === slides.length - 1;
  };
  const reveal = () => {
    const s = slides[at];
    if (s.dataset.reveal !== "true") return;
    s.classList.add("shown");
    $("#d-reveal").hidden = true;
    fit(s);
  };
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : deck.requestFullscreen?.())?.catch?.(() => {});
  $("#d-prev").onclick = () => go(at - 1);
  $("#d-next").onclick = () => go(at + 1);
  $("#d-reveal").onclick = reveal;
  $("#d-full").onclick = full;
  $("#d-print").onclick = () => {
    const st = document.createElement("style");
    st.textContent = "@page { size: landscape; margin: 10mm; }";
    document.head.append(st);
    slides.forEach((s) => s.classList.add("shown"));
    print();
    st.remove();
  };
  const onKey = (e) => {
    if (!deck.isConnected) return removeEventListener("keydown", onKey);
    if (e.target.closest?.("input, textarea")) return;
    const k = e.key;
    if (["ArrowRight", "PageDown", " "].includes(k)) { e.preventDefault(); go(at + 1); }
    else if (["ArrowLeft", "PageUp"].includes(k)) { e.preventDefault(); go(at - 1); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
    else if (k === "r" || k === "R" || k === "Enter") reveal();
    else if (k === "f" || k === "F") full();
  };
  addEventListener("keydown", onKey);
  let x0 = null;
  $("#d-stage").addEventListener("pointerdown", (e) => (x0 = e.clientX));
  $("#d-stage").addEventListener("pointerup", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) go(at + (dx < 0 ? 1 : -1));
  });
  const onResize = () => (deck.isConnected ? fit(slides[at]) : removeEventListener("resize", onResize));
  addEventListener("resize", onResize);
  go(0);
}

// ----- Certificate -----
function certificate() {
  const p = progress.get();
  const left = lessons.filter((l) => !passed(p, l.id));
  if (left.length)
    return view(`
    <section class="page-head center"><h1>Certificate</h1>
      <p class="lead">Pass all ${lessons.length} lesson quizzes to unlock your certificate. ${left.length} to go!</p>
      <a class="btn primary" href="#/lesson/${left[0].id}">Next: ${esc(left[0].title)}</a>
    </section>`, "Certificate");
  let name = "";
  try { name = localStorage.getItem(KEY + "-name") || ""; } catch {}
  view(`
  <section class="page-head center no-print"><h1>You did it!</h1><p class="lead">Type your name, then print it or save it as a PDF.</p>
    <div class="row center"><input id="name" class="input" placeholder="Your name" maxlength="60" value="${esc(name)}" aria-label="Your name"><button class="btn primary" id="print" type="button">Print / Save PDF</button><button class="btn" id="png" type="button">${icon("download", 16)} Download picture</button></div>
    <div class="cert-share" id="share">${!account.enabled() ? "" : account.current().user
      ? `<button class="btn" id="link" type="button">${icon("link", 16)} Get a share link</button><p class="small muted">Anyone with the link can check your certificate is real.</p>`
      : `<a class="btn" href="#/signin">${icon("link", 16)} Sign in to get a share link</a><p class="small muted">Signed in, you get a link anyone can use to check your certificate is real.</p>`}</div>
  </section>
  <div class="cert"><div class="cert-in">
    ${ART.pro}
    <p class="small caps">Certificate of completion</p>
    <h2 id="cname">${esc(name) || "Your Name"}</h2>
    <p>has completed</p>
    <h3>AI Skills Lab: Beginner to Pro</h3>
    <p class="muted">Safe AI use · What to ask · Prompt engineering · ${lessons.length} lessons and quizzes</p>
    <div class="cert-foot"><span>${fmtDate(new Date())}</span><span>Developed by ${AUTHOR}</span></div>
  </div></div>
  <div class="no-print cert-tell">${tellTeacher()}</div>`, "Certificate");
  confetti();
  $("#name").oninput = (e) => {
    $("#cname").textContent = e.target.value || "Your Name";
    try { localStorage.setItem(KEY + "-name", e.target.value); } catch {}
  };
  $("#print").onclick = () => print();
  let shared = "";
  const nm = () => $("#name").value.trim().replace(/\s+/g, " ");
  $("#png").onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const blob = await certificatePng({ name: nm() || "Your Name", date: fmtDate(new Date()), author: AUTHOR, link: shared });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "AI-Skills-Lab-certificate.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (err) { console.warn(err); notify("Couldn't make the picture", "Try printing it instead.", "alert", "info"); }
    $("#png").disabled = false;
  };
  const lnk = $("#link");
  if (lnk) lnk.onclick = async () => {
    if (!nm()) return notify("Type your name first", "It goes on the certificate.", "alert", "info");
    lnk.disabled = true;
    try {
      shared = `${location.origin}${location.pathname}#/verify/${await issueCertificate(nm())}`;
      $("#share").innerHTML = `<div class="row center"><input class="input" id="slink" readonly value="${esc(shared)}" aria-label="Share link"><button class="btn small" type="button" id="scopy">Copy</button>${navigator.share ? `<button class="btn small primary" type="button" id="sshare">${icon("link", 14)} Share</button>` : ""}</div><p class="small muted">Anyone with this link can check your certificate is real. The picture now includes it too.</p>`;
      $("#scopy").onclick = async () => { try { await navigator.clipboard.writeText(shared); notify("Link copied", "Share it with your family or teacher."); } catch { $("#slink").select(); } };
      const sh = $("#sshare");
      if (sh) sh.onclick = () => navigator.share({ title: "My AI Skills Lab certificate", text: `I finished all ${lessons.length} lessons of AI Skills Lab!`, url: shared }).catch(() => {});
      count("certificate");
    } catch (err) {
      console.warn(err);
      lnk.disabled = false;
      notify("Couldn't make the link", err?.code === "permission-denied"
        ? (account.needsConfirm() ? "Please confirm your email first (we sent you a link)." : "Your account doesn't show every lesson passed yet. Sign in on the device where you passed them.")
        : "Check your connection and try again.", "alert", "info");
    }
  };
}

// #/verify/ID: check a shared certificate is real
async function verifyPage(id) {
  const view = pageUI.view; // stops drawing if you move on while it checks
  const title = "Certificate check";
  view(`<section class="page-head center"><h1>${title}</h1><p class="lead">Checking...</p></section>`, title);
  if (!account.enabled()) return view(`<section class="page-head center"><h1>${title}</h1><p class="lead">Certificate checks work on ai-skills-lab.online.</p></section>`, title);
  try {
    const c = await getCertificate(id);
    view(c ? `<section class="page-head center verify">
        <span class="verify-ok">${icon("check", 30)}</span>
        <p class="eyebrow">Real certificate</p>
        <h1>${esc(c.name)}</h1>
        <p class="lead">finished all ${lessons.length} lessons and quizzes of AI Skills Lab: Beginner to Pro${c.issuedAt?.toDate ? `, on ${fmtDate(c.issuedAt.toDate())}` : ""}.</p>
        <a class="btn primary" href="#/learn">Start the free course</a>
      </section>` : `<section class="page-head center"><h1>${title}</h1><p class="lead">We couldn't find this certificate. Check the link is complete, or ask the person to send it again.</p><a class="btn" href="#/">Go home</a></section>`, title);
  } catch {
    view(`<section class="page-head center"><h1>${title}</h1><p class="lead">We couldn't check right now. Check your connection and try again.</p></section>`, title);
  }
}

function notFound() {
  view(`<section class="page-head center"><h1>Page not found</h1><p class="lead">That page doesn't exist.</p><a class="btn primary" href="#/">Go home</a></section>`, "Not found");
}

// ----- Accounts (optional sign-in) -----
// Page helpers for the community and admin screens (community-ui.js)
const UI = { view, head, md, esc, icon, notify, $, findSensitive, fmtDate, reduced, applyKai };
// Pages that load data draw themselves when it arrives. Each page change hands them a fresh copy of UI
// whose view() does nothing once you've moved on, so a slow page can't cover the one you're on now.
let navId = 0, pageUI = UI;

async function doSignIn(btn) {
  btn.disabled = true;
  try {
    const r = await account.signIn();
    if (r?.user) notify("Signed in", "Welcome to AI Skills Lab!");
  } catch (e) {
    console.warn(e);
    const why = e?.code === "auth/unauthorized-domain" ? "Sign-in isn't switched on for this address yet."
      : e?.code === "auth/network-request-failed" ? "Check your internet connection and try again." : "Please try again.";
    notify("Couldn't sign in", why, "alert", "info");
  } finally {
    btn.disabled = false;
  }
}

// The header: a Sign in button, or your picture with a small menu
function renderAccount(st) {
  const el = $("#acct");
  if (!el) return;
  el.hidden = !account.enabled() || !st.ready;
  if (el.hidden) return;
  if (!st.user) return void (el.innerHTML = `<a class="btn small acct-in" href="#/signin">${icon("user", 16)}<span>Sign in</span></a>`);
  const name = st.profile?.name || "Learner", emoji = st.profile?.emoji || "", photo = account.isTeacher() ? st.profile?.photo : "";
  const role = account.role();
  el.innerHTML = `
    <button class="acct-me" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Your account: ${esc(name)}">${CU.avatar(UI, name, emoji, "", photo)}</button>
    <div class="acct-menu" hidden>
      <div class="acct-who">${CU.avatar(UI, name, emoji, "", photo)}<div><b>${esc(name)}</b><span>${role === "super" ? "Super admin" : role === "admin" ? "Admin" : role === "teacher" ? "Verified teacher" : account.needsConfirm() ? "Email not confirmed" : "Signed in"}</span></div></div>
      <a href="#/write">${icon("pencil", 16)} Write a post</a>
      <a href="#/my-posts">${icon("doc", 16)} My posts</a>
      <a href="#/class">${icon("users", 16)} Classes</a>
      ${account.isAdmin() ? `<a href="#/admin">${icon("shield", 16)} Admin panel</a>` : ""}
      <a href="#/account">${icon("user", 16)} Your account</a>
      <button type="button" class="acct-out">${icon("logout", 16)} Sign out</button>
    </div>`;
  const btn = el.querySelector(".acct-me"), menu = el.querySelector(".acct-menu");
  const open = (on) => { menu.hidden = !on; btn.setAttribute("aria-expanded", on); };
  btn.onclick = (e) => { e.stopPropagation(); open(menu.hidden); };
  menu.onclick = (e) => { if (e.target.closest("a")) open(false); };
  el.querySelector(".acct-out").onclick = async () => {
    open(false);
    await signOutSaving();
    notify("Signed out", "Your progress is saved in your account, and comes back when you sign in.");
    if (/^#\/(write|my-posts|admin)/.test(location.hash)) location.hash = "#/";
  };
}
const closeAccountMenu = () => {
  const m = $("#acct .acct-menu");
  if (m && !m.hidden) { m.hidden = true; $("#acct .acct-me")?.setAttribute("aria-expanded", "false"); }
};

// ----- Router -----
const PRACTICE_TABS = [["#/practice", "Overview"], ["#/daily", "Daily challenge"], ["#/game", "Safe or Not?"], ["#/library", "Prompt Library"], ["#/builder", "Prompt Builder"], ["#/final", "Final Challenge"], ["#/glossary", "Glossary"]];
const TEACH_TABS = [["#/teach", "Teacher pack"], ["#/class", "Classes"], ["schools/", "For schools"]];
// The tabs at the top of the Practice and Teachers areas (not on worksheets and slides, which have their own bar)
function subnav(h) {
  const [tabs, label] = PRACTICE_TABS.some(([href]) => href === h) ? [PRACTICE_TABS, "Practice tools"]
    : h === "#/teach" || /^#\/class(\/|$)/.test(h) ? [TEACH_TABS, "For teachers"] : [];
  if (!tabs) return "";
  return `<nav class="subnav" aria-label="${label}">${tabs.map(([href, t]) => {
    const on = href === h || (href === "#/class" && h.startsWith("#/class/"));
    return `<a href="${href}"${on ? ' class="on" aria-current="page"' : ""}>${t}</a>`;
  }).join("")}</nav>`;
}
const routes = [
  [/^#?\/?$/, home, ""],
  [/^#\/learn$/, learn, "learn"],
  [/^#\/lesson\/([\w-]+)$/, lesson, "learn"],
  [/^#\/certificate$/, certificate, "learn"],
  [/^#\/kai$/, wardrobe, "learn"],
  [/^#\/sync\/([\w-]+)$/, syncPage, "learn"],
  [/^#\/practice$/, practice, "practice"],
  [/^#\/daily$/, dailyPage, "practice"],
  [/^#\/game$/, playGame, "practice"],
  [/^#\/library$/, libraryPage, "practice"],
  [/^#\/builder$/, builder, "practice"],
  [/^#\/final$/, finalChallenge, "practice"],
  [/^#\/glossary$/, glossaryPage, "practice"],
  [/^#\/tutor$/, tutor, "tutor"],
  [/^#\/blog$/, blog, "blog"],
  [/^#\/blog\/([\w-]+)$/, post, "blog"],
  [/^#\/blog\/c\/([\w-]+)$/, (id) => CU.communityPostPage(pageUI, id), "blog"],
  [/^#\/signin$/, () => CU.signInPage(pageUI), "blog"],
  [/^#\/account$/, () => CU.accountPage(pageUI), "blog"],
  [/^#\/welcome$/, () => CU.welcomePage(pageUI), "blog"],
  [/^#\/class$/, () => CL.classPage(pageUI), "teachers"],
  [/^#\/class\/join\/([A-Za-z0-9]{6})$/, (code) => CL.classPage(pageUI, code), "teachers"],
  [/^#\/class\/([A-Za-z0-9]{6})$/, (code) => CL.teacherPage(pageUI, code), "teachers"],
  [/^#\/verify\/([\w-]{6,40})$/, verifyPage, "learn"],
  [/^#\/write$/, () => CU.writePage(pageUI), "blog"],
  [/^#\/write\/([\w-]+)$/, (id) => CU.writePage(pageUI, id), "blog"],
  [/^#\/my-posts$/, () => CU.myPostsPage(pageUI), "blog"],
  [/^#\/admin(?:\/(review|posts|new|kai|users|stats|edit))?(?:\/([\w-]+))?\/?$/, (tab, id) => CU.adminPage(pageUI, tab || "review", id), "admin"],
  [/^#\/parents$/, parentsPage, "parents"],
  [/^#\/teach$/, teachIndex, "teachers"],
  [/^#\/teach\/([\w-]+)$/, worksheet, "teachers"],
  [/^#\/teach\/([\w-]+)\/slides$/, slidesPage, "teachers"],
];

let drawnEarly = false; // a page was drawn before sign-in had finished starting up
function render() {
  drawnEarly = !account.current().ready;
  core?.destroy();
  core = null;
  buddy.hide();
  document.body.classList.remove("deck-on");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  closeAccountMenu();
  const h = location.hash;
  const hit = routes.find(([re]) => re.test(h));
  const mine = ++navId;
  // once you have moved on, a slow page neither draws nor finds anything (its setup code then does nothing)
  pageUI = { ...UI, view: (...a) => { if (mine === navId) view(...a); }, $: (s) => (mine === navId ? $(s) : document.createElement("div")) };
  hit ? hit[1](...h.match(hit[0]).slice(1)) : notFound();
  const seg = (h.match(/^#\/([a-z-]+)/) || [])[1] || "home";
  count(`view:${hit ? seg : "not-found"}`);
  if (seg === "lesson" && hit) count(`open:${h.split("/")[2]}`);
  const sec = hit ? hit[2] : "";
  document.body.dataset.sec = sec;
  document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.sec === sec));
  navIndicator();
}

// Glowing pill that slides under the active nav link
function navIndicator() {
  const ind = $(".nav-ind"), a = $(".nav a.active");
  if (!ind) return;
  if (!a) return void (ind.style.opacity = "0");
  ind.style.width = a.offsetWidth + "px";
  ind.style.transform = `translateX(${a.offsetLeft}px)`;
  ind.style.opacity = "1";
  centreTab(a, !reduced());
}
// On narrow screens the tabs scroll sideways: keep the current one in view
function centreTab(a, smooth) {
  const nav = a.parentElement;
  if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" });
}

// The site moved to ai-skills-lab.online. Visitors on the old address are sent there, and their
// progress travels inside the link, the same way "Move progress" works, so nothing is lost.
const OLD_HOST = "ai-skills-lab-ar26.web.app", NEW_HOME = "https://ai-skills-lab.online/";
const moving = typeof location !== "undefined" && location.hostname === OLD_HOST;
async function moveHost() {
  let hash = location.hash;
  if (!hash.startsWith("#/sync/")) {
    try { const p = progress.get(); if (Object.keys(p).length) hash = "#/sync/" + (await encodeProgress(p, certName())); } catch {}
  }
  location.replace(NEW_HOME + hash);
}

let firstRoute = true;
function route() {
  if (moving) return;
  if (firstRoute || reduced()) {
    firstRoute = false;
    viaTransition = false;
    return render();
  }
  sweep();
  viaTransition = !!document.startViewTransition;
  transition(render);
}

if (typeof document !== "undefined") {
  if (moving) moveHost();
  addEventListener("hashchange", route);
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".copy-btn");
    if (b) copy(b.previousElementSibling.textContent, b);
    const si = e.target.closest("[data-signin]");
    if (si) doSignIn(si);
    // remember where you were, to come back after signing in
    if (e.target.closest(".acct-in") && location.hash !== "#/signin") try { sessionStorage.setItem("asl-back", location.hash || "#/"); } catch {}
    if (!e.target.closest("#acct")) closeAccountMenu();
  });
  addEventListener("keydown", (e) => e.key === "Escape" && closeAccountMenu());
  tooltips();
  // Kai's admin settings: the cached copy at once, then the latest
  applyKai(cachedKai());
  if (online()) fetchKai().then(applyKai).catch(() => {});
  // Optional accounts: the header button, and account pages redraw when you sign in or out
  let seen;
  account.onAccount((st) => {
    renderAccount(st);
    const key = st.ready ? `${st.user?.uid || ""}:${account.role() || ""}` : undefined;
    // (also when sign-in first finishes, if the page was drawn before then and is still showing "Loading...")
    if (key !== undefined && key !== seen && (seen !== undefined || drawnEarly) && /^#\/(write|my-posts|admin|signin|class|certificate|account|welcome)/.test(location.hash)) render();
    if (key !== undefined) seen = key;
    // signed in without a username yet: choose one first, then carry on where you were
    if (account.needsUsername() && location.hash !== "#/welcome") {
      try { if (!sessionStorage.getItem("asl-back")) sessionStorage.setItem("asl-back", location.hash === "#/signin" ? "#/" : location.hash || "#/"); } catch {}
      return void (location.hash = "#/welcome");
    }
    // signed in from the sign-in page: back to where you were
    if (st.ready && st.user && location.hash === "#/signin") {
      let back = "#/";
      try { back = sessionStorage.getItem("asl-back") || "#/"; sessionStorage.removeItem("asl-back"); } catch {}
      location.replace(location.pathname + location.search + safeBack(back));
    }
  });
  CU.initAuthForms(UI);
  initCloud();
  // progress arriving from the account (merged with this device's): refresh what shows it
  addEventListener("asl:progress-loaded", () => {
    renderChip(progress.get()._xp);
    if (/^(#\/?)?$|^#\/(learn|kai|certificate)$/.test(location.hash)) render();
  });
  account.initAccount();
  renderChip(progress.get()._xp);
  initPWA({
    onConnection: (online) => online
      ? notify("Back online", "Everything is up to date again.", "wifi")
      : notify("You're offline", "The course, quizzes and Kai still work.", "wifi", "info"),
  });
  footerInstall();
  addEventListener("resize", navIndicator);
  document.fonts?.ready.then(navIndicator);
  const rb = document.getElementById("readbar");
  if (rb) addEventListener("scroll", () => {
    const h = document.documentElement;
    rb.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100 + "%";
  }, { passive: true });
  route();
}
