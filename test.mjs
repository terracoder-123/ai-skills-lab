// Run: node test.mjs
import assert from "node:assert/strict";
import { lessons, levels, posts, kids } from "./docs/content.js";
import { glossary, library, game, parents } from "./docs/extras.js";
import { scorePrompt, findSensitive, tutorAnswer, buildPrompt, md, badges, shuffle, esc } from "./docs/app.js";
import { cover, NEXT, FIGS } from "./docs/visuals.js";
import { award, levelFor, liveStreak, week, newXP } from "./docs/xp.js";
import { POOL, challengeFor, record, answered, lastWeek, newDaily, dayNum } from "./docs/daily.js";
import { COLORS, ITEMS, ICONS, DEFAULT_LOOK, cleanLook, wear, unlocksBetween, lookOf } from "./docs/looks.js";
import { pack, unpack, encodeProgress, decodeProgress, merge, codeFrom } from "./docs/sync.js";
import { DISCUSS, worksheetHtml, slidesFor, indexHtml, ACTIVITIES, CURRICULUM, LESSON_CODES } from "./docs/teach.js";
import { LIMITS, checkPost, checkKai, fromFs } from "./docs/community.js";

// Every lesson diagram still points at a real lesson section
for (const key of Object.keys(FIGS)) {
  const [id, h] = key.split("|");
  assert.ok(lessons.find((l) => l.id === id)?.sections.some((s) => s.h === h), `diagram "${key}" has no matching section`);
  assert.ok(FIGS[key]().includes("<figure"), `diagram "${key}" renders nothing`);
}

// Course content is well formed
assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length, "duplicate lesson id");
for (const l of lessons) {
  assert.ok(levels.some((v) => v.id === l.level), `${l.id}: unknown level`);
  assert.ok(kids[l.id], `${l.id}: missing "In simple words" text`);
  assert.ok(l.sim?.bad && l.sim?.good, `${l.id}: missing comparison`);
  assert.ok(l.quiz.length >= 3, `${l.id}: needs 3+ questions`);
  for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length, `${l.id}: bad answer index in "${q.q}"`);
}
for (const v of levels) assert.ok(lessons.filter((l) => l.level === v.id).length >= 3, `${v.id}: too few lessons`);
assert.equal(new Set(posts.map((p) => p.slug)).size, posts.length, "duplicate post slug");
for (const p of posts) assert.ok(!/[—“”]/.test(p.title + p.body), `${p.slug}: em dash or curly quote (humanizer rule)`);
for (const [term, def] of glossary) assert.ok(term && def, "empty glossary entry");
for (const c of library) for (const [t, pr] of c.items) assert.ok(pr.includes("["), `${t}: template has no [BLANK]`);
for (const [text, safe, why] of game) assert.ok(text && typeof safe === "boolean" && why, "bad game entry");
for (const s of NEXT) assert.ok(s.words.reduce((n, [, p]) => n + p, 0) <= 100, `${s.text}: chances add up to more than 100%`);

// Prompt builder + checker
assert.ok(scorePrompt("write a poem").score <= 40);
const good = buildPrompt({
  context: "I run a small home bakery and want more weekend orders",
  role: "a social media marketer",
  ask: "Write 3 Instagram captions for our new chocolate cake",
  format: "each under 40 words with 2 hashtags",
  tone: "warm and fun, at most one emoji",
});
assert.ok(good.includes("You are a social media marketer."), good);
assert.equal(scorePrompt(good).score, 100, good);

// Private data detector
assert.deepEqual(findSensitive("help me write an essay about trees"), []);
assert.deepEqual(findSensitive("Write a 1,500-word report, under 40 words per point"), []);
for (const s of ["my password is Sunset@2024", "card 4111 1111 1111 1111", "my TFN is 123 456 782", "Medicare 2123 45670 1", "passport PA1234567", "call me on 0412 345 678", "ring +61 412 345 678", "home phone (02) 9876 5432", "mail me at a.b@example.com"])
  assert.ok(findSensitive(s).length, s);

// Offline tutor finds the right lesson or glossary word
assert.equal(tutorAnswer("What is prompt injection?").lesson, "pro-safety");
assert.equal(tutorAnswer("how do I fact check a hallucination").lesson, "fact-check");
assert.equal(tutorAnswer("what does CRAFT stand for").lesson, "craft");
assert.equal(tutorAnswer("What should I never share with AI?").lesson, "safe-use");
assert.equal(tutorAnswer("How do I spot a deepfake?").lesson, "images-voice-video");
assert.ok(tutorAnswer("What is a token?").text.startsWith("Token"));
assert.ok(tutorAnswer("my password is hunter2!").warn);
assert.equal(tutorAnswer("asdkjh qwe").lesson, undefined);

// Badges follow progress
assert.ok(badges({}).every((b) => !b.on));
const allBeginner = Object.fromEntries(lessons.filter((l) => l.level === "beginner").map((l) => [l.id, { best: 3, total: 3 }]));
const b = badges({ ...allBeginner, _game: { best: 12, total: 14 } });
assert.ok(b.find((x) => x.name === "Beginner graduate").on && b.find((x) => x.name === "Safety star").on && !b.find((x) => x.name === "AI Pro").on);

// XP levels and daily streaks
assert.equal(levelFor(0).level, 1);
assert.equal(levelFor(99).level, 1);
assert.equal(levelFor(100).level, 2);
assert.equal(levelFor(250).title, "Prompt Apprentice");
let xr = award(newXP(), 30, "2026-11-28");
assert.ok(xr.streakUp && xr.state.streak === 1 && xr.gained === 40, "first activity: base + day-1 bonus");
xr = award(xr.state, 20, "2026-11-28");
assert.ok(!xr.streakUp && xr.gained === 20, "same day: no second bonus");
xr = award(xr.state, 0, "2026-11-29");
assert.ok(xr.state.streak === 2 && xr.bonus === 20, "next day extends the streak");
xr = award(xr.state, 0, "2026-12-02");
assert.ok(xr.state.streak === 1 && xr.state.best === 2, "a missed day restarts the streak");
assert.equal(liveStreak(xr.state, "2026-12-03"), 1);
assert.equal(liveStreak(xr.state, "2026-12-05"), 0);
xr = award(award(newXP(), 0, "2026-01-31").state, 0, "2026-02-01");
assert.equal(xr.state.streak, 2, "streaks cross month ends");
assert.equal(week(xr.state, "2026-02-01").filter((d) => d.on).length, 2);
assert.ok(award(newXP(90), 0, "2026-03-01").leveledUp, "90 XP + 10 streak bonus reaches level 2");

// Daily challenge: one well-formed question per day, the same for everyone, one answer per day
assert.equal(POOL.length, lessons.reduce((n, l) => n + l.quiz.length, 0) + game.length + lessons.length, "pool = quiz + game + prompt picks");
for (const c of POOL) assert.ok(c.q && c.why && c.options.length >= 2 && c.answer >= 0 && c.answer < c.options.length, `bad daily item: ${c.q}`);
assert.equal(challengeFor("2026-11-29"), challengeFor("2026-11-29"), "same day, same challenge");
assert.notEqual(challengeFor("2026-11-29"), challengeFor("2026-11-30"), "a new challenge each day");
assert.equal(new Set(Array.from({ length: POOL.length }, (_, i) => challengeFor(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)))).size, POOL.length, "no repeats within one cycle");
assert.equal(dayNum("2026-03-01") - dayNum("2026-02-28"), 1);
let dr = record(newDaily(), "2026-11-29", true);
assert.ok(dr.fresh && answered(dr.state, "2026-11-29") === 1 && dr.state.wins === 1);
dr = record(dr.state, "2026-11-29", false);
assert.ok(!dr.fresh && dr.state.count === 1, "only one answer per day");
assert.equal(lastWeek(dr.state, "2026-11-30").filter((d) => d.res === 1).length, 1);
assert.equal(lastWeek(dr.state, "2026-11-30").length, 7);

// Kai's wardrobe: one unlock per level from 2 to 10, locked items never show, one item per slot
for (let lv = 2; lv <= 10; lv++) assert.equal(unlocksBetween(lv - 1, lv).length, 1, `level ${lv} should unlock exactly one thing`);
for (const x of ITEMS) assert.ok(ICONS[x.id], `${x.id}: missing wardrobe icon`);
for (const c of COLORS) assert.ok(c.level === 1 || (c.tint?.length === 2 && c.tint.every((t) => t.length === 3)), `${c.id}: bad tint`);
assert.deepEqual(cleanLook({ color: "gold", face: "visor", head: "crown", badge: "pin" }, 6), { ...DEFAULT_LOOK, badge: "pin" }, "locked items are removed");
assert.deepEqual(cleanLook({ color: "nope", face: "crown" }, 10), DEFAULT_LOOK, "unknown items and wrong slots are removed");
let lk = wear(wear(DEFAULT_LOOK, "glasses"), "visor");
assert.equal(lk.face, "visor", "a new face item replaces the old one");
assert.equal(wear(lk, "visor").face, "", "wearing it again takes it off");
assert.equal(lookOf({ _xp: { total: 2700 }, _kai: { color: "gold", head: "crown" } }).head, "crown");

// Moving progress: the link carries everything, survives bad input, and merging keeps the best of both
const pDays = ["2026-11-25", "2026-11-26", "2026-11-27"];
const pA = { [lessons[0].id]: { best: 3, total: 3 }, [lessons[5].id]: { best: 1, total: 3 }, _game: { best: 15, total: 20 }, _final: { best: 7, total: 10 }, _xp: { total: 480, streak: 3, best: 3, last: "2026-11-27", days: pDays }, _daily: { days: { "2026-11-26": 1, "2026-11-27": 0 }, count: 2, wins: 1 }, _kai: { color: "mint", face: "glasses", head: "", badge: "" } };
assert.deepEqual(unpack(pack(pA, "Sam")).p, pA, "pack/unpack round trip");
assert.equal(unpack(pack(pA, "Sam")).name, "Sam");
const code = await encodeProgress(pA, "");
assert.ok(code.length < 400, "the link code stays short enough for an easy QR code");
assert.deepEqual((await decodeProgress(code)).p, pA, "link code round trip");
assert.equal(codeFrom(`https://ai-skills-lab.online/#/sync/${code}`), code);
assert.equal(codeFrom("not a link at all"), "");
await assert.rejects(decodeProgress("zzzz!!"), "rejects junk");
const evil = unpack({ v: 1, l: "9x" + "-".repeat(30), g: [1e9, 5], x: [1e12, -4, "a", [20000, 1, 1]], k: ["<img>", 7] }).p;
assert.ok(evil[lessons[0].id].best <= lessons[0].quiz.length && !evil[lessons[1].id], "lesson scores are capped and checked");
assert.ok(evil._game.best <= evil._game.total && evil._xp.total <= 1e6 && evil._xp.streak === 0, "numbers are capped");
assert.equal(evil._kai.face, "", "non-text values are dropped");
const pB = { [lessons[0].id]: { best: 2, total: 3 }, [lessons[5].id]: { best: 3, total: 3 }, _xp: { total: 300, streak: 1, best: 1, last: "2026-11-28", days: ["2026-11-28"] }, _daily: { days: { "2026-11-27": 1, "2026-11-28": 1 }, count: 2, wins: 2 } };
const mAB = merge(pA, pB);
assert.equal(mAB[lessons[0].id].best, 3);
assert.equal(mAB[lessons[5].id].best, 3);
assert.equal(mAB._xp.total, 480, "XP takes the larger total, never the sum");
assert.equal(mAB._xp.streak, 4, "the streak is rebuilt from both devices' days");
assert.equal(mAB._daily.days["2026-11-27"], 1, "a right answer on either device counts");
assert.equal(mAB._kai.color, "mint");
assert.deepEqual(merge(mAB, mAB), mAB, "adding the same progress twice changes nothing");

// Teacher pack: two discussion questions per lesson, and every worksheet and deck renders
for (const l of lessons) {
  assert.equal(DISCUSS[l.id]?.length, 2, `${l.id}: needs 2 discussion questions`);
  const ws = worksheetHtml(l, "example.org");
  assert.ok(ws.includes("Answer key") && l.quiz.every((q) => ws.includes(esc(q.q))), `${l.id}: worksheet is missing parts`);
  assert.ok(slidesFor(l, md).filter((s) => s.reveal).length === l.quiz.length + 1, `${l.id}: slides need one reveal per question plus the prompt pair`);
}

// No emojis anywhere in the site code or content (owner wants a professional look)
import { readFileSync, existsSync, readdirSync } from "node:fs";

// SEO pages are up to date (run `node build.mjs` after any content change)
const sitemap = readFileSync(new URL("./docs/sitemap.xml", import.meta.url), "utf8");
for (const l of lessons) assert.ok(sitemap.includes(`/lesson/${l.id}/`) && existsSync(new URL(`./docs/lesson/${l.id}/index.html`, import.meta.url)), `${l.id}: SEO page missing, run node build.mjs`);
for (const p of posts) assert.ok(sitemap.includes(`/blog/${p.slug}/`) && existsSync(new URL(`./docs/blog/${p.slug}/index.html`, import.meta.url)), `${p.slug}: SEO page missing, run node build.mjs`);
const home = readFileSync(new URL("./docs/index.html", import.meta.url), "utf8");
assert.ok(home.includes('"@type":"Course"') && home.includes(`lesson/${lessons.at(-1).id}/`) && home.includes(`"courseWorkload":"PT${lessons.reduce((n, l) => n + l.mins, 0)}M"`), "home page SEO block is stale, run node build.mjs");
assert.ok(home.includes('name="google-site-verification"'), "Search Console verification tag removed from index.html; keep it or the site loses verification");
// Accounts and community posts: the app's checks match firestore.rules (test-rules.mjs runs the rules themselves)
const longBody = "This is a post about checking AI answers before trusting them, with enough words to pass the check.";
assert.deepEqual(checkPost({ title: "Check before you trust", body: longBody }), []);
assert.equal(checkPost({ title: "Hi", body: "short" }).length, 2, "short title and body are both reported");
assert.ok(checkPost({ title: "x".repeat(LIMITS.title[1] + 1), body: longBody }).length === 1);
assert.deepEqual(checkKai({ tips: ["Check before you trust!"], greeting: "Hi!", announcement: "" }), []);
assert.ok(checkKai({ tips: Array(LIMITS.tips + 1).fill("A line") }).length >= 1, "too many lines");
assert.ok(checkKai({ tips: ["x"] }).length === 1, "a line that is too short");
assert.equal(fromFs({ stringValue: "hi" }), "hi");
assert.equal(fromFs({ timestampValue: "2026-11-30T00:00:00Z" }), Date.parse("2026-11-30T00:00:00Z"));
assert.deepEqual(fromFs({ arrayValue: { values: [{ stringValue: "a" }, { booleanValue: true }] } }), ["a", true]);
assert.deepEqual(fromFs({ mapValue: { fields: { n: { integerValue: "3" } } } }), { n: 3 });
const rules = readFileSync(new URL("./firestore.rules", import.meta.url), "utf8");
assert.ok(rules.includes(`text(d.title, ${LIMITS.title[0]}, ${LIMITS.title[1]})`) && rules.includes(`text(d.body, ${LIMITS.body[0]}, ${LIMITS.body[1]})`), "post limits differ between community.js and firestore.rules");
assert.ok(rules.includes(`tips.size() <= ${LIMITS.tips}`) && rules.includes(`text(request.resource.data.greeting, ${LIMITS.greeting[0]}, ${LIMITS.greeting[1]})`) && rules.includes(`text(request.resource.data.announcement, ${LIMITS.announcement[0]}, ${LIMITS.announcement[1]})`), "Kai limits differ between community.js and firestore.rules");
assert.ok(existsSync(new URL("./docs/vendor/firebase/firebase.js", import.meta.url)), "the bundled Firebase SDK is missing");

// Offline app: every file the service worker saves exists (or installing fails), and every module is saved
const swSrc = readFileSync(new URL("./docs/sw.js", import.meta.url), "utf8");
const precache = JSON.parse(swSrc.match(/^const PRECACHE = (.*); \/\/ build:precache$/m)[1]);
for (const f of precache) assert.ok(f === "./" || existsSync(new URL("./docs/" + f, import.meta.url)), `sw.js saves ${f}, which doesn't exist: run node build.mjs`);
for (const f of readdirSync(new URL("./docs/", import.meta.url)).filter((f) => f.endsWith(".js") && f !== "sw.js"))
  assert.ok(precache.includes(f), `${f} isn't saved for offline use: run node build.mjs`);
const manifest = JSON.parse(readFileSync(new URL("./docs/manifest.webmanifest", import.meta.url), "utf8"));
for (const i of manifest.icons) assert.ok(existsSync(new URL("./docs/" + i.src, import.meta.url)), `manifest icon ${i.src} is missing`);
assert.ok(manifest.icons.some((i) => i.sizes === "512x512") && manifest.icons.some((i) => i.sizes === "192x192"), "install needs 192px and 512px icons");
assert.ok(home.includes('rel="manifest"'), "index.html must link the manifest");
// the home page carries a readable copy for search engines and AI tools without JavaScript
const pre = (home.match(/<!--seo:home-->([\s\S]*?)<!--\/seo:home-->/) || [])[1] || "";
assert.ok(pre.includes("<h1>Learn to use AI safely and well</h1>"), "index.html needs the readable home copy: run node build.mjs");
assert.ok(new Set(pre.match(/href="lesson\/[\w-]+\/"/g)).size === lessons.length, "the readable home copy links every lesson");
assert.ok(/html\.js \.prerender\s*\{\s*display:\s*none/.test(readFileSync(new URL("./docs/style.css", import.meta.url), "utf8")), "visitors with JavaScript must not see the readable copy");
// the AI for kids page and llms.txt (a plain summary for AI assistants) are built, complete and linked
const kidsPage = readFileSync(new URL("./docs/ai-for-kids/index.html", import.meta.url), "utf8");
assert.ok(sitemap.includes("/ai-for-kids/") && kidsPage.includes('"@type":"FAQPage"') && kidsPage.includes('"typicalAgeRange":"8-16"'), "AI for kids page is missing or stale: run node build.mjs");
for (const l of lessons.filter((l) => l.level === "beginner")) assert.ok(kidsPage.includes(`lesson/${l.id}/`), `the AI for kids page must link ${l.id}`);
assert.ok(home.includes('<a href="ai-for-kids/">AI for kids</a>') && pre.includes('href="ai-for-kids/"'), "the home page must link the AI for kids page");
assert.ok(home.includes('"typicalAgeRange":"8-"'), "the course needs its age range for search engines");
const llms = readFileSync(new URL("./docs/llms.txt", import.meta.url), "utf8");
assert.ok(llms.startsWith("# AI Skills Lab\n\n> "), "llms.txt needs a title and a one-line summary");
for (const l of lessons) assert.ok(llms.includes(`/lesson/${l.id}/)`), `llms.txt is missing ${l.id}: run node build.mjs`);
for (const p of posts) assert.ok(llms.includes(`/blog/${p.slug}/)`), `llms.txt is missing ${p.slug}: run node build.mjs`);

for (const f of ["app.js", "content.js", "extras.js", "visuals.js", "index.html", "fx.js", "core.js", "guide.js", "buddy.js", "xp.js", "daily.js", "looks.js", "store.js", "sync.js", "pwa.js", "teach.js", "sw.js", "manifest.webmanifest", "account.js", "community.js", "community-ui.js", "firebase-config.js", "guide-tips.js", "theme.js", "cloud.js", "classroom.js", "certificate.js", "stats.js", "profile.js"]) {
  const hit = readFileSync(new URL("./docs/" + f, import.meta.url), "utf8").replace(/©/g, "").match(/\p{Extended_Pictographic}/u);
  assert.ok(!hit, `${f}: contains emoji ${hit}`);
}

// Light and dark themes: every page picks a theme before it paints and has the switch; every colour
// token the stylesheet uses is defined for both themes; the logo comes from one place
const css = readFileSync(new URL("./docs/style.css", import.meta.url), "utf8");
const block = (sel) => css.slice(css.indexOf(sel), css.indexOf("}", css.indexOf(sel)));
const light = block(":root {"), dark = block(':root[data-theme="dark"] {');
for (const t of new Set(css.match(/var\(--c-[a-z0-9]+\)/g).map((v) => v.slice(4, -1))))
  assert.ok(light.includes(t + ":") && dark.includes(t + ":"), `${t} needs a light and a dark value`);
for (const f of ["index.html", "ai-for-kids/index.html", `lesson/${lessons[0].id}/index.html`]) {
  const html = readFileSync(new URL("./docs/" + f, import.meta.url), "utf8");
  assert.ok(html.includes('localStorage.getItem("asl-theme")') && html.includes("data-theme-toggle") && html.includes('class="logo"'), `${f}: theme script, switch or logo missing: run node build.mjs`);
}

// Signing in: Google, or email and password (log in, create an account, reset a forgotten password)
const { signInCard } = await import("./docs/community-ui.js");
const card = signInCard({ icon: () => "", esc: (s) => s }, "Sign in", "To write a post");
for (const part of ["data-signin", 'data-auth="login"', 'data-auth="signup"', 'data-auth="reset"', 'name="age"', 'inputmode="numeric"', 'class="check parent-ok" hidden', 'autocomplete="new-password"', 'autocomplete="current-password"'])
  assert.ok(card.includes(part), `the sign-in card is missing ${part}`);
assert.ok(!/13 or older, or a parent/.test(card), "sign-up asks for an age; only under-13s see the parent or guardian line");
assert.ok(readFileSync(new URL("./firestore.rules", import.meta.url), "utf8").includes("signedIn() && confirmed()"), "email accounts must confirm their address before posting");
const fbBundle = readFileSync(new URL("./docs/vendor/firebase/firebase.js", import.meta.url), "utf8");
for (const fn of ["createUserWithEmailAndPassword", "signInWithEmailAndPassword", "sendPasswordResetEmail", "sendEmailVerification", "updateProfile", "reload", "runTransaction"])
  assert.ok(new RegExp(`as ${fn}[,}]`).test(fbBundle), `the Firebase bundle needs ${fn}`);

// Classes, certificates, reminders and visitor counts
const { CODE, cleanCode } = await import("./docs/classroom.js");
assert.equal(cleanCode(" abc-234 "), "ABC234");
assert.ok(CODE.test("ABC234") && !CODE.test("ABC1O4") && !CODE.test("ABC23"), "class codes avoid 0, O, 1 and I");
const rulesText = readFileSync(new URL("./firestore.rules", import.meta.url), "utf8");
assert.ok(rulesText.includes(`passed >= ${lessons.length}`), `certificate rules must require all ${lessons.length} lessons`);
const { REMINDERS, googleReminder } = await import("./docs/daily.js");
for (const [hm] of REMINDERS) {
  const ics = readFileSync(new URL(`./docs/reminders/daily-${hm}.ics`, import.meta.url), "utf8");
  assert.ok(ics.includes("RRULE:FREQ=DAILY") && ics.includes(`T${hm}00`) && ics.includes("\r\n") && ics.includes("BEGIN:VALARM"), `reminder ${hm} is a daily calendar event with an alert`);
}
assert.ok(googleReminder("1600", new Date(2026, 10, 30)).includes("dates=20261201T160000%2F20261201T161000"), "Google Calendar link starts tomorrow");
const { statKey, count: countVisit, day: statDay } = await import("./docs/stats.js");
assert.equal(statKey("page:lesson/craft/"), "page:lesson-craft");
assert.equal(statDay(new Date("2026-11-30T20:30:00Z")), "2026-12-01", "visitor days follow Sydney time: 7:30 am on 1 December counts on 1 December");
countVisit("view:home"); // does nothing outside the site (and never throws)
const { summary } = await import("./docs/cloud.js");
assert.deepEqual(summary({ [lessons[0].id]: { best: 3, total: 3 }, [lessons[1].id]: { best: 1, total: 3 }, _xp: { total: 99.6 } }), { passed: 1, xp: 100 });

// School pack: privacy, terms and schools pages exist, are linked from every footer and give a contact;
// the fonts are the site's own (no Google Fonts); the flyer is there; "tell your teacher" collects nothing
for (const f of ["privacy", "terms", "schools"]) {
  const html = readFileSync(new URL(`./docs/${f}/index.html`, import.meta.url), "utf8");
  assert.ok(html.includes("hello@ai-skills-lab.online"), `${f}: needs the contact email`);
  assert.ok(sitemap.includes(`/${f}/`), `${f}: missing from the sitemap`);
}
for (const f of ["index.html", "schools/index.html", `lesson/${lessons[0].id}/index.html`]) {
  const html = readFileSync(new URL("./docs/" + f, import.meta.url), "utf8");
  assert.ok(html.includes('privacy/">Privacy</a>') && html.includes('terms/">Terms</a>') && html.includes('schools/">For schools</a>'), `${f}: footer links to Privacy, Terms and For schools`);
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(html), `${f}: fonts must come from the site itself`);
}
assert.ok(existsSync(new URL("./docs/schools/ai-skills-lab-flyer.pdf", import.meta.url)), "the schools flyer is missing");
for (const f of ["manrope", "space-grotesk", "jetbrains-mono", "orbitron"]) assert.ok(existsSync(new URL(`./docs/fonts/${f}.woff2`, import.meta.url)), `font ${f} is missing`);
const { teacherMail } = await import("./docs/visuals.js");
assert.ok(teacherMail().startsWith("mailto:?subject=") && teacherMail().includes("ai-skills-lab.online%2Fschools"), "tell-your-teacher opens the learner's own email app, with no address filled in");

// Tabs: Parents and Teachers are separate. The app and every search-engine page have both tabs, those
// pages mark the tab they belong to, the parents guide is for parents, and the teacher pack has the classroom activities
const appHtml = readFileSync(new URL("./docs/index.html", import.meta.url), "utf8");
assert.ok(appHtml.includes('<a href="#/parents" data-sec="parents">Parents</a>') && appHtml.includes('<a href="#/teach" data-sec="teachers">Teachers</a>') && !appHtml.includes("For Parents"), "index.html: needs the Parents and Teachers tabs");
for (const [f, tab] of [["parents", "Parents"], ["schools", "Teachers"], [`lesson/${lessons[0].id}`, "Course"], [`blog/${posts[0].slug}`, "Blog"], ["glossary", "Practice"], ["prompts", "Practice"], ["privacy", ""]]) {
  const nav = (readFileSync(new URL(`./docs/${f}/index.html`, import.meta.url), "utf8").match(/<nav class="nav nav-static"[^]*?<\/nav>/) || [""])[0];
  assert.ok(nav.includes(">Parents</a>") && nav.includes(">Teachers</a>") && !nav.includes("For Parents"), `${f}: header needs the Parents and Teachers tabs`);
  assert.equal((nav.match(/class="active">([^<]+)</) || [])[1] || "", tab, `${f}: the wrong tab is marked`);
}
assert.ok(!/teacher/i.test(parents.title + parents.lead) && !parents.body.includes("Classroom activities"), "the parents guide is for parents");
assert.ok(ACTIVITIES.length >= 5 && ACTIVITIES.every(([t]) => indexHtml(String).includes(`<b>${t}</b>`)), "the teacher pack lists the classroom activities");

// Quiz standards: four different options, one answer, an explanation; the right answer spread evenly over A to D,
// never given away by being much longer, and no "all/none of the above"
{
  const qs = lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, id: l.id })));
  const pos = [0, 0, 0, 0];
  let longest = 0;
  for (const q of qs) {
    assert.ok(q.options.length === 4 && new Set(q.options).size === 4, `${q.id}: needs 4 different options`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 && q.why.length > 20, `${q.id}: answer or explanation missing`);
    assert.ok(!q.options.some((o) => /\b(all|none) of the above\b/i.test(o)), `${q.id}: no "all/none of the above"`);
    const others = Math.max(...q.options.filter((_, k) => k !== q.answer).map((o) => o.length));
    assert.ok(q.options[q.answer].length - others < 10, `${q.id}: the right answer gives itself away by being much longer: ${q.q}`);
    if (q.options[q.answer].length > others) longest++;
    pos[q.answer]++;
  }
  pos.forEach((n, k) => assert.ok(n >= qs.length * 0.2 && n <= qs.length * 0.3, `answer ${"ABCD"[k]} is right in ${n} of ${qs.length} questions: spread them evenly`));
  assert.ok(longest <= qs.length * 0.35, `the right answer is the longest option in ${longest} of ${qs.length} questions`);
  for (const l of lessons) assert.ok(new Set(l.quiz.map((q) => q.answer)).size > 1, `${l.id}: all answers are the same letter`);
}

// Curriculum: real v9.0 Digital Technologies codes, each used by a lesson, printed on worksheets and listed for schools
const bandOf = { 4: "Years 3 and 4", 6: "Years 5 and 6", 8: "Years 7 and 8", 10: "Years 9 and 10" };
for (const [code, [band]] of Object.entries(CURRICULUM)) {
  const m = code.match(/^AC9TDI(4|6|8|10)[PK]\d{2}$/);
  assert.ok(m && band === bandOf[m[1]], `${code}: not a v9.0 Digital Technologies code, or the wrong year band`);
  assert.ok(Object.values(LESSON_CODES).some((c) => c.includes(code)), `${code}: no lesson links to it`);
}
const schoolsHtml = readFileSync(new URL("./docs/schools/index.html", import.meta.url), "utf8");
for (const [id, codes] of Object.entries(LESSON_CODES)) {
  const l = lessons.find((x) => x.id === id);
  assert.ok(l, `curriculum: unknown lesson ${id}`);
  for (const c of codes) {
    assert.ok(CURRICULUM[c], `${id}: unknown code ${c}`);
    assert.ok(worksheetHtml(l, "example.org").includes(c), `${id}: worksheet is missing ${c}`);
    assert.ok(schoolsHtml.includes(c), `schools page is missing ${c}`);
  }
}

// Usernames and profile pictures: sensible names pass, contact details and rude or reserved names don't,
// every picture is an initial on a colour or a plain drawing, with a short id and a name for screen
// readers, new accounts start on the grey initial, and people who chose an emoji before keep a match
{
  const { checkUsername, AVATARS, INITIALS, DEFAULT_PICTURE, isAvatar, avatarPicker, avatarArt, avatarId, initialOf, usernameKey } = await import("./docs/profile.js");
  for (const ok of ["Sam_K", "koala42", "Blue_Fox", "Sussex_Kid", "abc"]) assert.equal(checkUsername(ok), "", `${ok} should be allowed`);
  for (const bad of ["ab", "a".repeat(21), "Sam K", "sam@mail", "kid0412345678", "admin", "Kai", "f" + "uck_off"]) assert.ok(checkUsername(bad), `${bad} should be refused`);
  assert.equal(usernameKey("  Sam_K "), "sam_k");
  const all = [...INITIALS, ...AVATARS];
  assert.equal(new Set(all.map(([id]) => id)).size, all.length, "each picture once");
  for (const [id, label, top, bottom, art] of all) {
    // ids fit the database rule (text of at most 16 characters); drawings are shapes only, nothing that runs
    assert.ok(/^(initial-)?[a-z]{2,16}$/.test(id) && id.length <= 16 && label.length > 1 && isAvatar(id) && /^#[0-9a-f]{6}$/.test(top) && /^#[0-9a-f]{6}$/.test(bottom), `picture ${id}`);
    if (id.startsWith("initial-")) assert.equal(art, undefined, `${id} is a letter, not a drawing`);
    else assert.ok(/^(<(path|circle|ellipse|rect) [^<>]*\/>)+$/.test(art) && !/\bon\w+=|href|url\(/i.test(art), `picture ${id} is plain shapes`);
  }
  assert.equal(INITIALS.length % 6, 0, "the colours fill whole rows of the picker (6 across on phones)");
  assert.equal(AVATARS.length % 24, 0, "the drawings fill whole rows (6 or 8 across)");
  // the picker: a radio for each picture, on the grey initial unless the person chose something else
  const fresh = avatarPicker(esc);
  assert.ok(DEFAULT_PICTURE === "initial-grey" && fresh.includes('value="initial-grey" checked') && (fresh.match(/type="radio"/g) || []).length === all.length, "new accounts start on the grey initial");
  assert.ok(!fresh.includes("<details open") && fresh.includes("Your initial") && fresh.includes("<svg"), "the choices start closed, with a plain person shape until there's a username");
  assert.ok(avatarPicker(esc, AVATARS[3][0], "Sam").includes(`value="${AVATARS[3][0]}" checked`) && avatarPicker(esc, "initial-blue", "sam_k").includes('aria-hidden="true">S</span>'), "the picker shows the chosen picture and the letter");
  assert.ok(!isAvatar("<b>") && !isAvatar(""), "only real pictures can be saved");
  assert.equal(avatarId("\u{1F428}"), "koala", "an old emoji choice maps to a drawing");
  assert.ok(avatarPicker(esc, "\u{1F428}").includes('value="koala" checked') && !isAvatar("\u{1F428}"), "the picker starts on the matching drawing, and new saves use ids");
  // the letter: the first letter or number, upper case; no letter gives the person shape
  assert.deepEqual(["sam_k", "_x9", "42go", "___", ""].map(initialOf), ["S", "X", "4", "", ""]);
  assert.ok(avatarArt("initial-green", "av", "zoe").endsWith('aria-hidden="true">Z</span>') && avatarArt("initial-green", "", "___").includes("<svg"), "initial pictures draw the letter");
  assert.ok(!avatarArt("initial-blue", "", '<img src=x onerror=alert(1)>').includes("<img"), "only a letter or number is ever drawn from a name");
  assert.ok(avatarArt("fox").includes('aria-hidden="true"') && avatarArt("nope") === "" && avatarArt("<b>") === "", "unknown pictures draw nothing");
}

// Security: every inline script on every page is allowed by its fingerprint in the Content-Security-Policy,
// the hosting config sends the security headers, and the password, photo and return-link checks hold
{
  const { createHash } = await import("node:crypto");
  const hosting = JSON.parse(readFileSync(new URL("./firebase.json", import.meta.url), "utf8")).hosting;
  const hdr = Object.fromEntries(hosting.headers.find((h) => h.source === "**").headers.map((h) => [h.key, h.value]));
  for (const k of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options", "Permissions-Policy", "Strict-Transport-Security"]) assert.ok(hdr[k], `firebase.json needs ${k}: run node build.mjs`);
  const csp = hdr["Content-Security-Policy"];
  assert.ok(/object-src 'none'/.test(csp) && /frame-ancestors 'self'/.test(csp) && !/'unsafe-eval'/.test(csp) && !/script-src[^;]*'unsafe-inline'/.test(csp), "the CSP must stay strict");
  const pages = (dir) => readdirSync(new URL(dir, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "vendor" ? [] : pages(dir + e.name + "/")) : e.name.endsWith(".html") ? [dir + e.name] : []));
  for (const f of pages("./docs/")) for (const m of readFileSync(new URL(f, import.meta.url), "utf8").matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g))
    assert.ok(csp.includes(`'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`), `${f}: an inline script isn't in the CSP: run node build.mjs`);
  const { passwordProblem, safeBack, isPhoto } = await import("./docs/profile.js");
  for (const bad of ["short1", "password123", "qwerty123", "aaaaaaaaaa", "sam_k_rocks!", "jane.doe2026"]) assert.ok(passwordProblem(bad, { email: "jane.doe@example.com", username: "Sam_K" }), `${bad} should be refused`);
  for (const good of ["correct-horse-battery", "Purple Koala Jumps 42"]) assert.equal(passwordProblem(good, { email: "jane@example.com", username: "Sam_K" }), "", `${good} should be fine`);
  assert.equal(safeBack("#/learn"), "#/learn");
  for (const bad of ["//evil.example", "https://evil.example", "#/welcome", "javascript:alert(1)", "#/x\"onload"]) assert.equal(safeBack(bad), "#/", `return link ${bad}`);
  assert.ok(isPhoto("data:image/jpeg;base64,AAAA") && !isPhoto("https://example.com/a.jpg") && !isPhoto("data:image/svg+xml;base64,AAAA") && !isPhoto("data:image/jpeg;base64,AA\"onerror=x"), "only small JPEG photos");
}

// Misc
assert.deepEqual([...shuffle([1, 2, 3, 4])].sort(), [1, 2, 3, 4]);
assert.equal(cover("abc"), cover("abc"), "covers must be stable per post");
assert.ok(!md("<script>x</script>").includes("<script>"));

console.log(`all checks passed (${lessons.length} lessons, ${lessons.reduce((n, l) => n + l.quiz.length, 0)} questions, ${posts.length} posts, ${glossary.length} glossary words, ${game.length} game rounds)`);
