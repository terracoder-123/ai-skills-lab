// Run: node test.mjs
import assert from "node:assert/strict";
import { lessons, levels, posts, kids } from "./docs/content.js";
import { glossary, library, game } from "./docs/extras.js";
import { scorePrompt, findSensitive, tutorAnswer, buildPrompt, md, badges, shuffle } from "./docs/app.js";
import { cover, NEXT, FIGS } from "./docs/visuals.js";
import { award, levelFor, liveStreak, week, newXP } from "./docs/xp.js";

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
for (const s of ["my password is Sunset@2024", "card 4111 1111 1111 1111", "NIC 901234567V", "call me on 077 123 4567", "mail me at a.b@example.com"])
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

// No emojis anywhere in the site code or content (owner wants a professional look)
import { readFileSync, existsSync } from "node:fs";

// SEO pages are up to date (run `node build.mjs` after any content change)
const sitemap = readFileSync(new URL("./docs/sitemap.xml", import.meta.url), "utf8");
for (const l of lessons) assert.ok(sitemap.includes(`/lesson/${l.id}/`) && existsSync(new URL(`./docs/lesson/${l.id}/index.html`, import.meta.url)), `${l.id}: SEO page missing, run node build.mjs`);
for (const p of posts) assert.ok(sitemap.includes(`/blog/${p.slug}/`) && existsSync(new URL(`./docs/blog/${p.slug}/index.html`, import.meta.url)), `${p.slug}: SEO page missing, run node build.mjs`);
const home = readFileSync(new URL("./docs/index.html", import.meta.url), "utf8");
assert.ok(home.includes('"@type":"Course"') && home.includes(`lesson/${lessons.at(-1).id}/`) && home.includes(`"courseWorkload":"PT${lessons.reduce((n, l) => n + l.mins, 0)}M"`), "home page SEO block is stale, run node build.mjs");
assert.ok(home.includes('name="google-site-verification"'), "Search Console verification tag removed from index.html; keep it or the site loses verification");
for (const f of ["app.js", "content.js", "extras.js", "visuals.js", "index.html", "fx.js", "core.js", "guide.js", "buddy.js", "xp.js"]) {
  const hit = readFileSync(new URL("./docs/" + f, import.meta.url), "utf8").replace(/©/g, "").match(/\p{Extended_Pictographic}/u);
  assert.ok(!hit, `${f}: contains emoji ${hit}`);
}

// Misc
assert.deepEqual([...shuffle([1, 2, 3, 4])].sort(), [1, 2, 3, 4]);
assert.equal(cover("abc"), cover("abc"), "covers must be stable per post");
assert.ok(!md("<script>x</script>").includes("<script>"));

console.log(`all checks passed (${lessons.length} lessons, ${lessons.reduce((n, l) => n + l.quiz.length, 0)} questions, ${posts.length} posts, ${glossary.length} glossary words, ${game.length} game rounds)`);
