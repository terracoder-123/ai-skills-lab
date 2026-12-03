// Generates crawlable, shareable HTML pages for search engines from the course content.
// Run after any content change:  node build.mjs   (then node test.mjs, then deploy)
// ponytail: pages for deleted lessons/posts are not removed; delete their folders by hand if that ever happens.
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { AUTHOR, AUTHOR_URL, INSTAGRAM, levels, lessons, posts, kids } from "./docs/content.js";
import { glossary, parents, library, game } from "./docs/extras.js";
import { esc, md, simBlock, HOME, AUDIENCE, RULES, STORY } from "./docs/app.js";
import { ART, KAI_FACE, FIGS, cover, LOGO, LOGO_FLAT, THEME_BTN, tellTeacher } from "./docs/visuals.js";
import { REMINDERS } from "./docs/daily.js";
import { CURRICULUM, codesFor, AC_URL } from "./docs/teach.js";

export const BASE = "https://ai-skills-lab.online";
export const CONTACT = "hello@ai-skills-lab.online"; // public contact for privacy questions and schools
const POLICY_DATE = "3 December 2026"; // when the privacy policy and terms last changed // canonical host (ai-skills-lab-ar26.web.app and GitHub Pages are mirrors)
const DOCS = new URL("./docs/", import.meta.url);
const today = new Date().toISOString().slice(0, 10);
const SITE = "AI Skills Lab";
const COURSE = "AI Skills Lab: Beginner to Pro";
const author = { "@type": "Person", name: AUTHOR, url: AUTHOR_URL };
const slug = (s) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ld = (o) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...o }).replace(/</g, "\\u003c")}</script>`;

const INDEX = readFileSync(new URL("index.html", DOCS), "utf8");
const FAVICON = `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(LOGO_FLAT).replace(/%20/g, " ")}">`;
// Picks light or dark before the page paints: the visitor's saved choice, else their device setting (theme.js does the rest)
const THEME_JS = `<script>try{var t=localStorage.getItem("asl-theme")}catch(e){}t=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;t=="dark"&&document.querySelector('meta[name="theme-color"]').setAttribute("content","#060e24")</script>`;
// the site's own fonts (style.css has the @font-face rules); the two used for most text load first
const FONTS = (pre) => ["manrope", "space-grotesk"].map((f) => `<link rel="preload" href="${pre}fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n  ");

function footer(pre) {
  return `
  <footer class="foot">
    <div class="wrap">
      ${lessonLinks(pre)}
      <nav class="foot-links" aria-label="Footer">
        <a href="${pre}#/learn">Course</a><a href="${pre}#/practice">Practice</a><a href="${pre}#/game">Safe or Not?</a><a href="${pre}prompts/">Prompt Library</a><a href="${pre}glossary/">Glossary</a><a href="${pre}ai-for-kids/">AI for kids</a><a href="${pre}parents/">Parents</a><a href="${pre}#/teach">Teacher pack</a><a href="${pre}#/class">Classes</a><a href="${pre}schools/">For schools</a><a href="${pre}#/blog">Blog</a>
      </nav>
      <a class="social-ig" href="${INSTAGRAM}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg><span>Follow Kai on Instagram <b>@kai_ai_tutor</b></span></a>
      <p class="muted small">Free to use. Lessons are general guidance, not professional advice. <a href="${pre}privacy/">Privacy</a> · <a href="${pre}terms/">Terms</a></p>
    </div>
    <div class="credit"><div class="wrap">© 2026 AI Skills Lab <span aria-hidden="true">·</span> Designed and developed by <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a></div></div>
  </footer>`;
}

// Footer "sitemap": every lesson, grouped by level, linking to its crawlable page
function lessonLinks(pre) {
  return `<div class="foot-lessons">${levels.map((v) => `
        <div><b>${v.name}</b>${lessons.filter((l) => l.level === v.id).map((l) => `<a href="${pre}lesson/${l.id}/">${esc(l.title)}</a>`).join("")}</div>`).join("")}
      </div>`;
}

// The main tabs, as in index.html. `sec` marks the tab a page belongs to (the app slides a pill under
// its tab; these pages have no script for that, so the CSS gives the marked tab the same pill).
const TABS = [["", "Home"], ["#/learn", "Course", "learn"], ["#/practice", "Practice", "practice"], ["#/tutor", "Talk to Kai", "tutor"], ["#/blog", "Blog", "blog"], ["parents/", "Parents", "parents"], ["#/teach", "Teachers", "teachers"]];
const tabs = (pre, sec) => TABS.map(([href, name, s]) => `<a href="${pre}${href}"${sec && s === sec ? ' class="active"' : ""}>${name}</a>`).join("");

function page({ path, title, desc, type = "article", body, schema, image = `${BASE}/og-image.png`, sec = "" }) {
  const depth = path.split("/").filter(Boolean).length;
  const pre = "../".repeat(depth);
  const url = `${BASE}/${path}`;
  const html = `<!doctype html>
<html lang="en-AU">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | ${SITE}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="author" content="${AUTHOR}">
  <link rel="canonical" href="${url}">
  <script>if(location.hostname==="ai-skills-lab-ar26.web.app")location.replace("${BASE}"+location.pathname+location.hash)</script>
  <meta property="og:type" content="${type}">
  <meta property="og:locale" content="en_AU">
  <meta property="og:site_name" content="${SITE}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#ffffff">
  ${THEME_JS}
  <link rel="manifest" href="${pre}manifest.webmanifest">
  <link rel="apple-touch-icon" href="${pre}assets/apple-touch-icon.png">
  ${FAVICON}
  ${FONTS(pre)}
  <link rel="stylesheet" href="${pre}style.css">
  <script type="module" src="${pre}fx.js"></script>
  ${schema.map(ld).join("\n  ")}
</head>
<body>
  <div class="bg" aria-hidden="true"></div>
  <header class="top">
    <div class="wrap bar">
      <a class="brand" href="${pre}">
        ${LOGO}
        <span>AI Skills Lab</span>
      </a>
      <nav class="nav nav-static" aria-label="Main">
        ${tabs(pre, sec)}
      </nav>
      <div class="bar-end">${THEME_BTN}<a class="btn primary small cta" href="${pre}#/learn">Start learning</a></div>
    </div>
  </header>
  <main class="wrap">${body(pre)}</main>
  ${footer(pre)}
</body>
</html>
`;
  const dir = new URL(path, DOCS);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("index.html", dir), html);
  return path;
}

const urls = [""];
const firstSentence = (body) => { const p = body.split("\n")[0]; return (p.match(/^.*?[.!?](?=\s|$)/) || [p])[0]; };

// Lessons
for (const [i, l] of lessons.entries()) {
  const lv = levels.find((v) => v.id === l.level);
  const prev = lessons[i - 1], next = lessons[i + 1];
  urls.push(page({
    path: `lesson/${l.id}/`,
    sec: "learn",
    title: l.title,
    desc: l.intro.length > 158 ? l.intro.slice(0, 155).replace(/\s+\S*$/, "") + "..." : l.intro,
    schema: [
      { "@type": "LearningResource", name: l.title, description: l.intro, learningResourceType: "Lesson", educationalLevel: lv.name, timeRequired: `PT${l.mins}M`, inLanguage: "en-AU", isAccessibleForFree: true, author, teaches: l.takeaways, isPartOf: { "@type": "Course", name: COURSE, url: `${BASE}/` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Course", item: `${BASE}/` }, { "@type": "ListItem", position: 2, name: l.title, item: `${BASE}/lesson/${l.id}/` }] },
    ],
    body: (pre) => `
    <article class="lesson">
      <div class="lesson-head">
        <div>
          <p class="crumb"><a href="${pre}#/learn">Course</a> <span class="tag lvl ${l.level}">${lv.name}</span> Lesson ${i + 1} of ${lessons.length} · ${l.mins} min</p>
          <h1 class="split">${esc(l.title)}</h1>
          <p class="lead">${esc(l.intro)}</p>
          <a class="btn primary" href="${pre}#/lesson/${l.id}">Open the interactive lesson and quiz</a>
        </div>
        ${ART[l.level]}
      </div>
      ${kids[l.id] ? `<aside class="kids">${KAI_FACE}<div><b>Kai says, in simple words</b><p>${esc(kids[l.id])}</p></div></aside>` : ""}
      ${l.sections.map((s) => `<section><h2>${esc(s.h)}</h2>${md(s.body)}${FIGS[l.id + "|" + s.h]?.() || ""}</section>`).join("")}
      ${simBlock(l.sim)}
      <aside class="callout"><strong>Remember</strong><ul>${l.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></aside>
      <aside class="callout try"><strong>Test yourself</strong>
        <ul>${l.quiz.map((q) => `<li>${esc(q.q)}</li>`).join("")}</ul>
        <p>Answer these in the interactive lesson to get instant feedback and earn progress.</p>
        <a class="btn primary small" href="${pre}#/lesson/${l.id}">Take the quiz</a>
      </aside>
      <nav class="pager">
        ${prev ? `<a class="btn" href="${pre}lesson/${prev.id}/">← ${esc(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a class="btn" href="${pre}lesson/${next.id}/">${esc(next.title)} →</a>` : `<a class="btn" href="${pre}#/learn">Back to the course →</a>`}
      </nav>
    </article>`,
  }));
}

// Blog posts
for (const p of posts) {
  const desc = p.body.split("\n")[0].slice(0, 155).replace(/\s+\S*$/, "") + "...";
  urls.push(page({
    path: `blog/${p.slug}/`,
    sec: "blog",
    title: p.title,
    desc,
    schema: [{ "@type": "BlogPosting", headline: p.title, description: desc, datePublished: p.date, dateModified: p.date, author, image: `${BASE}/og-image.png`, mainEntityOfPage: `${BASE}/blog/${p.slug}/`, publisher: { "@type": "Organization", name: SITE, url: `${BASE}/` } }],
    body: (pre) => `
    <article class="post">
      <p class="crumb"><a href="${pre}#/blog">← All posts</a></p>
      <h1 class="split">${esc(p.title)}</h1>
      <div class="byline"><span class="avatar">AR</span><span>By <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a> · <time datetime="${p.date}">${new Date(p.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time></span></div>
      ${cover(p.slug)}
      ${md(p.body)}
      <aside class="callout try"><strong>Want to practise?</strong><p>The free course goes from Beginner to Pro, with a quiz in every lesson.</p><a class="btn small" href="${pre}#/learn">Open the course</a></aside>
    </article>`,
  }));
}

// Glossary
urls.push(page({
  path: "glossary/",
  sec: "practice",
  title: "AI glossary: AI words explained simply",
  desc: `${glossary.length} AI terms explained in plain English for kids, students and adults: prompt, hallucination, deepfake, prompt injection, multimodal AI and more.`,
  schema: [{ "@type": "DefinedTermSet", name: "AI Skills Lab glossary", hasDefinedTerm: glossary.map(([t, d]) => ({ "@type": "DefinedTerm", name: t, description: d, url: `${BASE}/glossary/#${slug(t)}` })) }],
  body: () => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Word bank</p><h1 class="split">AI glossary</h1><p class="lead">${glossary.length} AI words explained in simple language, for every age.</p></div><div class="head-art">${ART.beginner}</div></section>
    <dl class="gloss">${glossary.map(([t, d]) => `<div class="card" id="${slug(t)}"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`,
}));

// Prompt library: every prompt on one crawlable page
const promptTotal = library.reduce((n, c) => n + c.items.length, 0);
urls.push(page({
  path: "prompts/",
  sec: "practice",
  title: "Free AI prompt library: copy-ready prompts for study, writing and work",
  desc: `${promptTotal} free, copy-ready AI prompts for students, parents, teachers and professionals, for study, writing, work, research, creativity and family. Fill in the [BRACKETS] and paste into any AI chatbot.`,
  schema: [{ "@type": "CollectionPage", name: "AI Skills Lab prompt library", description: `${promptTotal} free, copy-ready AI prompts with [BRACKETS] to fill in.`, url: `${BASE}/prompts/`, inLanguage: "en-AU", isPartOf: { "@type": "WebSite", name: SITE, url: `${BASE}/` }, hasPart: library.flatMap((c) => c.items.map(([t, p]) => ({ "@type": "CreativeWork", name: t, text: p, genre: c.cat }))) }],
  body: (pre) => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Copy · Fill · Paste</p><h1 class="split">Prompt Library</h1><p class="lead">${promptTotal} ready-made prompts for study, writing, work, research, creativity and family. Copy one, replace the [BRACKETS] with your own details, and paste it into any AI tool.</p><a class="btn primary" href="${pre}#/library">Open the interactive library</a></div><div class="head-art">${ART.practice}</div></section>
    <aside class="callout"><strong>Safety reminder</strong><p>Never put passwords, ID numbers or other people's private details into the brackets.</p></aside>
    ${library.map((c) => `<h2>${esc(c.cat)}</h2><div class="grid3">${c.items.map(([t, p]) => `<div class="card lib-card"><h3>${esc(t)}</h3><div class="prompt-box"><pre>${esc(p)}</pre></div></div>`).join("")}</div>`).join("")}
    <aside class="callout try"><strong>Want to write your own?</strong><p>The free course teaches the CRAFT formula, so your prompts work first time.</p><a class="btn small" href="${pre}lesson/craft/">Learn the CRAFT formula</a></aside>`,
}));

// Parents (teachers have their own tab: the teacher pack, classes and the For schools page)
urls.push(page({
  path: "parents/",
  sec: "parents",
  title: "AI safety for parents",
  desc: parents.lead,
  schema: [{ "@type": "Article", headline: parents.title, description: parents.lead, author, inLanguage: "en-AU" }],
  body: (pre) => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Parents and carers</p><h1 class="split">${parents.title}</h1><p class="lead">${parents.lead}</p></div><div class="head-art">${ART.family}</div></section>
    <a class="card teach-promo" href="${pre}ai-for-kids/"><span><b>AI for kids</b><small>Where to start with a child: what AI is in simple words, the 5 golden rules, the Beginner lessons and a game to play together.</small></span><span class="arr">→</span></a>
    <article class="lesson doc">${md(parents.body)}</article>
    ${tellTeacher()}`,
}));

// AI for kids: one page for parents (and kids) searching for a safe way to learn about AI
const beginner = lessons.filter((l) => l.level === "beginner");
const KIDS_POSTS = ["is-chatgpt-safe-for-kids", "what-age-can-kids-use-ai", "ai-companions-what-parents-should-know", "how-to-explain-ai-to-a-child", "family-rules-for-ai-homework", "back-to-school-ai-checklist", "fun-ways-kids-learn-with-ai", "talking-to-kids-about-ai", "family-code-word-ai-voice-scams"]
  .map((s) => posts.find((p) => p.slug === s) || fail(`AI for kids links to a missing post: ${s}`));
function fail(msg) { throw new Error(msg); }
export const KIDS_FAQ = [
  ["What age is AI Skills Lab for?", "Children from about 8 (around Year 3) can start with the Beginner level, which is written in simple words and can be read aloud. Older kids, teens and adults can carry on through the Intermediate, Advanced and Pro levels."],
  ["Does my child need a chatbot account?", "No. The lessons, quizzes and games all work without a chatbot account, and there's no sign-up for AI Skills Lab either. Progress is saved in the browser, or in your account if you sign in."],
  ["Is it free?", "Yes. Every lesson, quiz, game and tool is free, with no ads."],
  ["Is Kai a real chatbot?", "No. Kai is a helper that runs in the browser and only answers from the course itself, so nothing your child types to Kai leaves the device. If they type something private, like a phone number or a password, Kai tells them not to share it."],
  ["Can we do it together, or in class?", "Yes. The lessons work well side by side with a grown-up, and the free teacher pack has a printable worksheet with an answer key, and a slide deck, for every lesson."],
  ["Where should we start?", `With the first lesson, "${beginner[0].title}". It takes ${beginner[0].mins} minutes. Then play Safe or Not? together.`],
];
const kidsDesc = "Free AI course for kids in Australia, aged 8 and up: short lessons in simple words, games, quizzes and a friendly guide. Learn what AI is and use it safely.";
urls.push(page({
  path: "ai-for-kids/",
  title: "AI for kids: a free, safe AI course with games and quizzes",
  desc: kidsDesc,
  schema: [
    { "@type": "FAQPage", name: "AI for kids", description: kidsDesc, url: `${BASE}/ai-for-kids/`, inLanguage: "en-AU", typicalAgeRange: "8-16", audience: { "@type": "EducationalAudience", educationalRole: "student", audienceType: "Children and teenagers" }, isPartOf: { "@type": "WebSite", name: SITE, url: `${BASE}/` },
      hasPart: beginner.map((l) => ({ "@type": "LearningResource", name: l.title, url: `${BASE}/lesson/${l.id}/`, description: kids[l.id], educationalLevel: "Beginner", timeRequired: `PT${l.mins}M`, typicalAgeRange: "8-", isAccessibleForFree: true })),
      mainEntity: KIDS_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` }, { "@type": "ListItem", position: 2, name: "AI for kids", item: `${BASE}/ai-for-kids/` }] },
  ],
  body: (pre) => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Ages 8 and up · Free · No sign-up</p><h1 class="split">AI for kids</h1><p class="lead">Short lessons in simple words, games and quizzes that teach kids what AI is, what's safe to share with it, and how to check what it says. Kai, a friendly guide, explains every lesson. It's free, with no sign-up and no chatbot account needed.</p>
      <div class="row"><a class="btn primary" href="${pre}lesson/${beginner[0].id}/">Start the first lesson</a><a class="btn" href="${pre}#/game">Play Safe or Not?</a></div></div><div class="head-art">${ART.beginner}</div></section>
    <article class="lesson doc kids-page">
      <aside class="kids">${KAI_FACE}<div><b>Kai says, in simple words</b><p>${esc(kids["what-is-ai"])}</p></div></aside>
      <section><h2>What is AI? Explained for kids</h2><p>${esc(kids["ai-around-you"])}</p><p>The first ${beginner.length} lessons explain how chatbots work, what's safe to ask them, and why it's always worth checking what they say. Every lesson can be read aloud, and each one ends with a short quiz.</p></section>
      <section><h2>The 5 golden rules of AI safety</h2><ol class="rules">${RULES.map(([h, d]) => `<li>${esc(h)}<span>${esc(d)}</span></li>`).join("")}</ol></section>
      <section><h2>Start here: ${beginner.length} lessons for beginners</h2><div class="kid-lessons">${beginner.map((l, i) => `<a class="card lesson-card lvl beginner" href="${pre}lesson/${l.id}/"><span class="num">${String(i + 1).padStart(2, "0")}</span><span class="t">${esc(l.title)}<small>${esc(kids[l.id])}</small></span><span class="badge dim">${l.mins} min</span></a>`).join("")}</div></section>
      <section><h2>Learn by playing</h2><ul>
        <li><a href="${pre}#/game"><strong>Safe or Not?</strong></a> Decide whether ${game.length} everyday AI situations are safe, and find out why.</li>
        <li><a href="${pre}#/daily"><strong>Daily challenge</strong></a>: one new question every day, worth bonus XP.</li>
        <li><a href="${pre}#/tutor"><strong>Talk to Kai</strong></a>: ask about any AI word or idea. Kai runs in the browser and only answers from the course.</li>
        <li><strong>XP, streaks and levels</strong>, and new outfits for Kai as you level up.</li>
        <li><a href="${pre}glossary/"><strong>AI glossary</strong></a>: ${glossary.length} AI words explained simply.</li></ul></section>
      <section><h2>For parents and teachers</h2><p>It's even better when a grown-up joins in. These guides answer the questions parents ask most:</p>
        <ul>${KIDS_POSTS.map((p) => `<li><a href="${pre}blog/${p.slug}/">${esc(p.title)}</a></li>`).join("")}</ul>
        <p>The <a href="${pre}parents/">guide for parents</a> has family AI rules and conversation starters, and the free <a href="${pre}#/teach">teacher pack</a> has a printable worksheet with an answer key, and a slide deck, for every lesson. Schools can read <a href="${pre}schools/">how it fits the Australian framework for AI in schools</a>.</p>
        ${tellTeacher()}</section>
      <section><h2>Questions parents ask</h2>${KIDS_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}</section>
      <aside class="callout try"><strong>Ready to start?</strong><p>The first lesson takes ${beginner[0].mins} minutes, and there's nothing to sign up for.</p><a class="btn primary small" href="${pre}lesson/${beginner[0].id}/">Start the first lesson</a></aside>
    </article>`,
}));

// Privacy policy, terms and the page for schools (plain English; drafts for the owner to check)
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;
const lessonLink = (pre, id) => { const l = lessons.find((x) => x.id === id) || fail(`unknown lesson ${id}`); return `<a href="${pre}lesson/${l.id}/">${esc(l.title)}</a>`; };
const policyHead = (eyebrow, h1, lead) => `<section class="page-head"><p class="eyebrow" data-decode>${eyebrow}</p><h1 class="split">${h1}</h1><p class="lead">${lead}</p><p class="small muted">Last updated ${POLICY_DATE}</p></section>`;

urls.push(page({
  path: "privacy/",
  title: "Privacy policy",
  desc: "How AI Skills Lab handles information: no ads, no tracking cookies, nothing sold. Accounts are optional, and you can delete yours and everything in it at any time.",
  schema: [{ "@type": "WebPage", name: "Privacy policy", url: `${BASE}/privacy/`, inLanguage: "en-AU", isPartOf: { "@type": "WebSite", name: SITE, url: `${BASE}/` } }],
  body: (pre) => `
    ${policyHead("Privacy", "Privacy policy", "AI Skills Lab is a free course for kids, students and adults. We collect as little as we can, never show ads, and never sell anything about you.")}
    <article class="lesson doc policy">
      <section><h2>The short version</h2><ul>
        <li>No ads, no tracking cookies, and nothing is sold or shared for advertising.</li>
        <li>You don't need an account. Without one, your progress stays in your browser.</li>
        <li>With an account, we keep only what the site needs: your username and profile picture, your sign-in, your progress, and things you choose to make, like a class or a blog post.</li>
        <li>You can delete your account and everything in it at any time.</li></ul></section>
      <section><h2>Without an account</h2><ul>
        <li><strong>Your progress</strong> (lessons, quiz scores, XP, streaks and Kai's outfits) is saved in your browser, on your device. It isn't sent to us.</li>
        <li><strong>Talk to Kai</strong> runs in your browser. What you type to Kai stays on your device.</li>
        <li><strong>Visitor counts.</strong> To see which pages and lessons are useful, the site adds one to a counter, like "the CRAFT lesson was opened today". It records only the page and the date: no cookies, no IDs and nothing that identifies you, and each page counts once per visit. If your browser asks sites not to track you (Do Not Track or Global Privacy Control), nothing is counted.</li>
        <li><strong>Moving progress</strong> with the QR code or link: the progress travels inside the link itself, not through our servers.</li>
        <li>The site's fonts, pictures and code all come from the site itself. Nothing is loaded from advertising or tracking companies.</li></ul></section>
      <section><h2>With an account</h2><p>Signing in is optional. You can sign in with Google, or with an email address and password. We keep:</p><ul>
        <li><strong>Your username and your picture: your initial on a colour, or one of our drawings.</strong> We don't keep your real name or photo, even if you sign in with Google.</li>
        <li><strong>Your email address</strong>, to sign you in and send account emails, like confirming your address or resetting your password. We don't send newsletters or marketing.</li>
        <li><strong>Your progress</strong>, so it follows you between devices.</li>
        <li><strong>Classes</strong> you join or teach. A teacher sees each student's username and picture, which lessons they've passed, their XP and when they were last active. Nothing else.</li>
        <li><strong>For verified teachers</strong>: the school name you give us when you ask to be verified, any announcements you post for your classes, and the photo you choose to add. Your username, picture and school are shown to the students in your classes.</li>
        <li><strong>Your certificate</strong>, if you make a share link: your name, the lessons passed and the date. Anyone with the link can see it.</li>
        <li><strong>Blog posts</strong> you write. An admin reads each post and, if it's approved, it appears on the blog with your name.</li></ul></section>
      <section><h2>Who can see what</h2><ul>
        <li><strong>You</strong> can see everything in your account.</li>
        <li><strong>Your teacher</strong>, only for classes you choose to join, sees the details listed above.</li>
        <li><strong>Admins</strong> review blog posts and can see account names and roles. They can't see your progress.</li>
        <li><strong>Everyone</strong> can see published blog posts, and certificate links you share.</li></ul></section>
      <section><h2>Where your information is kept</h2><p>The site and its data are hosted by Google Firebase (Firebase Hosting, Authentication and Cloud Firestore). Google processes this information for us as our service provider, and it may be stored on servers outside Australia. Database rules make sure people can only reach what they're allowed to see. When you sign in with Google, Google's own privacy policy also applies to that sign-in.</p></section>
      <section><h2>Children</h2><p>AI Skills Lab is made for learners from about 8 years old, and nobody needs an account to use the lessons. When someone creates an account with an email address, they enter their age. Anyone under 13 must also confirm they have permission from a parent or guardian. The age is used only for this check and is not stored. Accounts use a username, never a real name, and we never show ads or build profiles of children. Parents and guardians can ask us to delete a child's account at any time.</p></section>
      <section><h2>Your choices</h2><ul>
        <li><strong>Delete your account</strong> and everything saved in it at any time: open your account menu, then <a href="${pre}#/account">Your account</a>.</li>
        <li><strong>Leave a class</strong> from the <a href="${pre}#/class">Classes</a> page.</li>
        <li><strong>Sign out</strong> to clear your progress from a shared device. It stays safe in your account.</li>
        <li><strong>Clear your browser's site data</strong> to remove progress saved without an account.</li></ul></section>
      <section><h2>Questions and requests</h2><p>To ask a question, correct something, or ask us to delete information, email ${mail}. We aim to reply within a week. We try to handle personal information in line with the Australian Privacy Principles. If you're not happy with our answer, you can contact the Office of the Australian Information Commissioner (oaic.gov.au).</p></section>
      <section><h2>Changes</h2><p>If this policy changes, we'll update this page and the date at the top.</p></section>
    </article>`,
}));

urls.push(page({
  path: "terms/",
  title: "Terms of use",
  desc: "The simple rules for using AI Skills Lab: free lessons for learning, optional accounts, kind blog posts, and free use of the teacher pack for teaching.",
  schema: [{ "@type": "WebPage", name: "Terms of use", url: `${BASE}/terms/`, inLanguage: "en-AU", isPartOf: { "@type": "WebSite", name: SITE, url: `${BASE}/` } }],
  body: (pre) => `
    ${policyHead("Terms", "Terms of use", "The simple rules for using AI Skills Lab.")}
    <article class="lesson doc policy">
      <section><h2>Using AI Skills Lab</h2><ul>
        <li>The course, games and tools are free, and you can use them without an account.</li>
        <li>Lessons are general guidance about using AI safely and well, not professional, legal or medical advice. AI tools change quickly, so always check important information.</li></ul></section>
      <section><h2>Accounts</h2><ul>
        <li>Accounts are optional. To create one, you need to be 13 or older, or have a parent's or guardian's permission.</li>
        <li>Choose a username that isn't your real name, keep your password to yourself, and tell us if you think someone else has used your account.</li>
        <li>You can delete your account at any time from <a href="${pre}#/account">Your account</a>.</li></ul></section>
      <section><h2>Blog posts</h2><ul>
        <li>Posts must be your own work, kind, honest and about using AI well. Never include personal details, yours or anyone else's.</li>
        <li>An admin reviews every post, and can decline or remove posts that don't fit these rules.</li>
        <li>By posting, you let AI Skills Lab show your post on the site with your name.</li></ul></section>
      <section><h2>Classes</h2><p>Teachers who use classroom mode are responsible for using it in line with their school's policies, and for sharing class codes only with their students.</p></section>
      <section><h2>The teacher pack and lessons</h2><p>The lessons, worksheets and slides are © AI Skills Lab. Teachers and parents may print, copy and share them for free, non-commercial teaching. Please don't sell them or present them as your own.</p></section>
      <section><h2>What we can't promise</h2><p>We work hard to keep the site accurate and running, but we provide it as it is, and can't promise it will always be available or free of mistakes. Nothing in these terms limits rights you have under the Australian Consumer Law.</p></section>
      <section><h2>Changes and contact</h2><p>We may update these terms, and the date at the top shows when. Questions: ${mail}. See also the <a href="${pre}privacy/">privacy policy</a>.</p></section>
    </article>`,
}));

// For schools: the Australian Framework for Generative AI in Schools, the curriculum, classroom mode, privacy
const FRAMEWORK = [
  ["Teaching and learning", ["study-with-ai", "writing-with-ai", "iterate"]],
  ["Human and social wellbeing", ["healthy-habits", "what-to-ask"]],
  ["Transparency", ["what-is-ai", "images-voice-video"]],
  ["Fairness", ["ethics"]],
  ["Accountability", ["fact-check", "evaluate-output"]],
  ["Privacy, security and safety", ["safe-use", "photos-files-voice", "pro-safety"]],
];
const SCHOOL_FAQ = [
  ["Is it really free?", "Yes. Every lesson, quiz, game, worksheet and slide deck is free, with no ads."],
  ["Do students need accounts?", "Not for the lessons. Accounts are only needed for classroom mode, and students can sign in with Google or an email address. Under-13s need a parent's or guardian's permission to make one. You can also teach from the front of the room with the slides, with no student accounts at all."],
  ["What devices does it work on?", "Any modern browser on laptops, Chromebooks, iPads and phones. It can be installed like an app, and works offline once installed."],
  ["What can teachers see?", "In classroom mode, each student's username and picture, how many lessons they've passed, their XP and when they were last active. Verified teachers also see which lessons each student has passed, and can download it as a spreadsheet. Nothing else."],
  ["What does a verified teacher account add?", "Ask from Your account and tell us your school. Once we've checked it, you can add a photo of yourself (students use their initial or one of our drawings), see each student's progress lesson by lesson, download it, and post short announcements for your classes."],
  ["Where is data stored?", "On Google Firebase, which may store data outside Australia. There are no ads, no tracking cookies, and students and teachers can delete their account and everything in it at any time."],
  ["Who made it?", `AI Skills Lab was designed and built by ${AUTHOR}. Email ${CONTACT} with any questions.`],
];
urls.push(page({
  path: "schools/",
  sec: "teachers",
  title: "AI Skills Lab for schools: a free AI safety course with classroom mode",
  desc: "Free AI safety and prompting lessons for Australian classrooms, Years 3 to 12, with classroom mode, worksheets, slides and quizzes. Supports the Australian Framework for Generative AI in Schools.",
  schema: [
    { "@type": "FAQPage", name: "AI Skills Lab for schools", url: `${BASE}/schools/`, inLanguage: "en-AU", audience: { "@type": "EducationalAudience", educationalRole: "teacher" }, isPartOf: { "@type": "WebSite", name: SITE, url: `${BASE}/` },
      mainEntity: SCHOOL_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` }, { "@type": "ListItem", position: 2, name: "For schools", item: `${BASE}/schools/` }] },
  ],
  body: (pre) => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Free · Years 3 to 12 · No ads</p><h1 class="split">AI Skills Lab for schools</h1>
      <p class="lead">Short, practical lessons that teach students to use AI safely, ask good questions and check what AI tells them. Free for every school, with classroom mode to see how your students are going, and a worksheet and slides for every lesson.</p>
      <div class="row"><a class="btn primary" href="${pre}#/class">Start a class</a><a class="btn" href="${pre}#/teach">Open the teacher pack</a><a class="btn" href="${pre}schools/ai-skills-lab-flyer.pdf">Download the flyer (PDF)</a></div></div><div class="head-art">${ART.family}</div></section>
    <article class="lesson doc schools-page">
      <section><h2>Why teach AI skills now</h2><p>Students already use AI chatbots for homework and for fun, often without knowing what's safe to share or how to check an answer. Since 2024, schools across Australia have been putting the Australian Framework for Generative AI in Schools into practice. AI Skills Lab gives you ready-made lessons to do that in class, in about 5 minutes of reading each, with a quiz to check understanding.</p></section>
      <section><h2>How it fits the Australian Framework for Generative AI in Schools</h2><p>The framework has six principles. These lessons cover each one:</p>
        <dl class="framework">${FRAMEWORK.map(([p, ids]) => `<div><dt>${esc(p)}</dt><dd>${ids.map((id) => lessonLink(pre, id)).join(", ")}</dd></div>`).join("")}</dl></section>
      <section><h2>And the Australian Curriculum</h2>
        <p>The lessons link to these Australian Curriculum v9.0 <a href="${AC_URL}" target="_blank" rel="noopener">Digital Technologies</a> content descriptions. Many of the links are through ACARA's elaborations about AI, which are optional examples of how to teach a content description. Each code is also printed on that lesson's worksheet.</p>
        <div class="table-wrap"><table class="ac-table"><thead><tr><th scope="col">Code</th><th scope="col">What the lessons connect to</th><th scope="col">Lessons</th></tr></thead><tbody>
        ${Object.entries(CURRICULUM).map(([code, [band, what, elab]]) => `<tr><td>${code}</td><td>${esc(what)}<br><small>${band}${elab ? " · through an elaboration" : ""}</small></td><td>${lessons.filter((l) => codesFor(l.id).includes(code)).map((l) => lessonLink(pre, l.id)).join(", ")}</td></tr>`).join("")}
        </tbody></table></div>
        <p>They also support three general capabilities. In <strong>Digital Literacy</strong>, the Beginner lessons cover practising digital safety and wellbeing (managing online safety, digital privacy and identity, and digital wellbeing), and the research, data and writing lessons cover investigating and respecting intellectual property. The fact-checking and judging lessons build <strong>Critical and Creative Thinking</strong>, and the bias, honesty and deepfake lessons build <strong>Ethical Understanding</strong>.</p>
        <p>ACARA's <a href="https://www.australiancurriculum.edu.au/curriculum-information/understand-this-curriculum-connection/artificial-intelligence/" target="_blank" rel="noopener">Curriculum connection: Artificial intelligence</a> groups AI learning into understanding how AI works, types of AI, and responsible use. The course covers all three, from "What AI is (and isn't)" to prompt injection.</p></section>
      <section><h2>Classroom mode in three steps</h2><ol class="steps">
        <li><strong>Start a class.</strong> Sign in with Google or email, open <a href="${pre}#/class">Classes</a> and give your class a name. You get a 6-letter code.</li>
        <li><strong>Students join.</strong> They sign in and type the code, or open the link you share.</li>
        <li><strong>See how they're going.</strong> Each student's lessons passed, XP and when they were last active. Remove a student or delete the class at any time.</li></ol></section>
      <section><h2>Privacy, in plain words</h2><ul>
        <li>No ads, no tracking cookies, and nothing is sold.</li>
        <li>Students don't need an account for the lessons. Accounts use a username and an initial or one of our drawings, never a real name or photo.</li>
        <li>Teachers see only a username and picture, lessons passed, XP and last active.</li>
        <li>Anyone can delete their account and everything in it at any time.</li>
        <li>Hosted on Google Firebase. Read the full <a href="${pre}privacy/">privacy policy</a>.</li></ul></section>
      <section><h2>Ready-made lesson plans</h2><ul>
        <li><strong>One lesson, great for Safer Internet Day (about 40 minutes):</strong> ${lessonLink(pre, "safe-use")}, then the <a href="${pre}#/game">Safe or Not?</a> game as a class, then a discussion question from the worksheet.</li>
        <li><strong>A term unit for Years 3 to 6:</strong> the six Beginner lessons, one a week, each with its worksheet. Start with ${lessonLink(pre, "ai-around-you")}.</li>
        <li><strong>Years 7 to 9:</strong> the Beginner lessons, then Intermediate: ${lessonLink(pre, "craft")}, fact-checking, studying and writing with AI.</li>
        <li><strong>Years 10 to 12:</strong> Intermediate, Advanced and Pro: research, data, deepfakes, ethics, AI at work and prompt injection.</li></ul>
        <p>Every lesson has a 3-question quiz, a printable worksheet with an answer key, and slides to present. Younger students can listen to each lesson read aloud.</p></section>
      <section><h2>Questions schools ask</h2>${SCHOOL_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a).replace(esc(CONTACT), mail)}</p>`).join("")}</section>
      <aside class="callout try"><strong>Ready to try it?</strong><p>Start a class in a minute, or look through the teacher pack first.</p><div class="row"><a class="btn primary small" href="${pre}#/class">Start a class</a><a class="btn small" href="${pre}#/teach">Teacher pack</a></div></aside>
    </article>`,
}));

// Sitemap + robots
writeFileSync(new URL("sitemap.xml", DOCS), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${BASE}/${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
writeFileSync(new URL("robots.txt", DOCS), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);

// Daily reminders: one calendar file per time (floating local time, repeating daily, with an alert)
mkdirSync(new URL("reminders/", DOCS), { recursive: true });
for (const [hm, label] of REMINDERS) writeFileSync(new URL(`reminders/daily-${hm}.ics`, DOCS), [
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI Skills Lab//Daily challenge//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  "BEGIN:VEVENT", `UID:daily-challenge-${hm}@ai-skills-lab.online`, `DTSTAMP:${today.replace(/-/g, "")}T000000Z`, `DTSTART:${today.replace(/-/g, "")}T${hm}00`,
  "DURATION:PT10M", "RRULE:FREQ=DAILY", "SUMMARY:AI Skills Lab daily challenge", `DESCRIPTION:Today's question is waiting: ${BASE}/#/daily (${label})`, `URL:${BASE}/#/daily`,
  "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Today's AI Skills Lab question is waiting", "TRIGGER:PT0M", "END:VALARM",
  "END:VEVENT", "END:VCALENDAR", "",
].join("\r\n"));

// llms.txt (llmstxt.org): a plain summary of the site with links, for AI assistants and AI search
const quizTotal = lessons.reduce((n, l) => n + l.quiz.length, 0);
const item = (name, path, note) => `- [${name}](${BASE}/${path})${note ? ": " + note : ""}`;
writeFileSync(new URL("llms.txt", DOCS), `# ${SITE}

> A free online course, made for learners in Australia and open to everyone, that teaches kids, students and adults to use AI safely and write better prompts: ${lessons.length} short lessons from Beginner to Pro, each with a quiz, plus games, a prompt library and a glossary. No ads, and no sign-up needed.

${SITE} was designed and built by ${AUTHOR}. Children from about 8 (around Year 3) can start with the Beginner level, which is written in simple words, and every lesson has a "Kai says, in simple words" summary and can be read aloud. Older kids, teens and adults carry on through the Intermediate, Advanced and Pro levels. The lessons and ${quizTotal} quiz questions work without a chatbot account, progress is saved in the browser (or in the learner's account if they sign in), and the app works offline once installed. Kai, the course's guide, is a helper that runs in the browser and answers only from the course.

## Start here
${item(SITE, "", "the course, the 5 golden rules of AI safety and the full lesson list")}
${item("AI for kids", "ai-for-kids/", "where to start with a child: what AI is in simple words, the golden rules and the Beginner lessons")}
${item("AI safety for parents", "parents/", "family AI rules, conversation starters, Australian age rules and signs a child may need help")}
${item("For schools", "schools/", "how the course fits the Australian Framework for Generative AI in Schools and the Australian Curriculum, classroom mode, privacy and lesson plans")}

${levels.map((v) => `## ${v.name} lessons: ${v.blurb}
${lessons.filter((l) => l.level === v.id).map((l) => item(l.title, `lesson/${l.id}/`, `${l.intro} (${l.mins} min)`)).join("\n")}`).join("\n\n")}

## Practice and reference
${item("Prompt Library", "prompts/", `${library.reduce((n, c) => n + c.items.length, 0)} copy-ready prompts for study, writing, work, research, creativity and family`)}
${item("AI glossary", "glossary/", `${glossary.length} AI words explained simply`)}

## Blog
${posts.map((p) => item(p.title, `blog/${p.slug}/`, firstSentence(p.body))).join("\n")}

## Optional
${item("Privacy policy", "privacy/", "what is stored, who can see it, and how to delete it")}
${item("Terms of use", "terms/", "the rules for using the site and the teacher pack")}
${item("Sitemap", "sitemap.xml", "every page on the site")}
- [Kai on Instagram](${INSTAGRAM}): short tips about using AI safely and writing better prompts
`);

// Home page: structured data + footer lesson links, between markers
const mins = lessons.reduce((n, l) => n + l.mins, 0);
const homeSchema = [
  { "@type": "WebSite", name: SITE, url: `${BASE}/`, inLanguage: "en-AU" },
  { "@type": "Organization", name: SITE, url: `${BASE}/`, logo: `${BASE}/assets/icon-512.png`, sameAs: [INSTAGRAM], areaServed: { "@type": "Country", name: "Australia" } },
  { "@type": "Course", name: COURSE, description: "Free course on using AI safely and writing better prompts, from Beginner to Pro, with quizzes, games and a prompt library.", url: `${BASE}/`, provider: { "@type": "Person", name: AUTHOR, url: AUTHOR_URL }, inLanguage: "en-AU", isAccessibleForFree: true, educationalLevel: "Beginner to advanced", typicalAgeRange: "8-", audience: ["student", "parent", "teacher"].map((educationalRole) => ({ "@type": "EducationalAudience", educationalRole })), offers: { "@type": "Offer", price: 0, priceCurrency: "USD", category: "Free" }, hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: `PT${mins}M` }, hasPart: lessons.map((l) => ({ "@type": "LearningResource", name: l.title, url: `${BASE}/lesson/${l.id}/` })) },
];
// A readable copy of the home page for search engines and AI tools that don't run JavaScript.
// Visitors with JavaScript never see it: an html.js class hides it, and the app replaces it.
function homeCopy() {
  const ms = lessons.map((l) => l.mins), quizTotal = lessons.reduce((n, l) => n + l.quiz.length, 0);
  const promptTotal = library.reduce((n, c) => n + c.items.length, 0);
  return `<div class="prerender">
    <section class="page-head"><p class="eyebrow">${esc(HOME.tag)}</p><h1>Learn to use AI safely and well</h1><p class="lead">${esc(HOME.lead)}</p>
      <div class="row"><a class="btn primary" href="lesson/${lessons[0].id}/">Start the first lesson</a><a class="btn" href="#/learn">See the course</a></div></section>
    <section><h2>Meet Kai, your friendly AI guide</h2><p>${esc(HOME.kai)}</p></section>
    <section><h2>Hi, I'm Althaf</h2>${HOME.about.map((t) => `<p>${esc(t)}</p>`).join("")}<p><a href="blog/why-i-built-ai-skills-lab/">Read why I built AI Skills Lab</a></p></section>
    <section><h2>Who it's for</h2><ul>${AUDIENCE.map(([, h, d]) => `<li><strong>${esc(h)}:</strong> ${esc(d)}</li>`).join("")}</ul><p>Teaching a child about AI? Start with <a href="ai-for-kids/">AI for kids</a>: what AI is in simple words, the 5 golden rules and the Beginner lessons on one page.</p></section>
    <section><h2>The 5 golden rules of AI safety</h2><ol>${RULES.map(([h, d]) => `<li><strong>${esc(h)}.</strong> ${esc(d)}</li>`).join("")}</ol></section>
    <section><h2>What you'll learn</h2><ul>${STORY.map(([, , , h, d, id]) => `<li><a href="lesson/${id}/"><strong>${esc(h)}</strong></a>: ${esc(d)}</li>`).join("")}</ul></section>
    <section><h2>The course: ${lessons.length} short lessons from Beginner to Pro</h2>
      <p>Each lesson takes ${Math.min(...ms)} to ${Math.max(...ms)} minutes and ends with a quiz (${quizTotal} questions in all). Every lesson has a "Kai says, in simple words" summary and can be read aloud.</p>
      ${levels.map((v, i) => `<h3>Level ${i + 1}: ${esc(v.name)}. ${esc(v.blurb)}</h3><ol>${lessons.filter((l) => l.level === v.id).map((l) => `<li><a href="lesson/${l.id}/">${esc(l.title)}</a> (${l.mins} min)</li>`).join("")}</ol>`).join("\n      ")}</section>
    <section><h2>Practise what you learn</h2><ul>
      <li><strong>Daily challenge:</strong> one new question every day, worth bonus XP.</li>
      <li><strong>Safe or Not?</strong> Decide whether ${game.length} everyday AI situations are safe, and learn why.</li>
      <li><a href="prompts/"><strong>Prompt Library</strong></a>: ${promptTotal} ready-made prompts for study, writing, work, creativity and family.</li>
      <li><strong>Prompt Builder:</strong> build a CRAFT prompt step by step and get an instant score.</li>
      <li><strong>Final Challenge:</strong> 10 random questions from the whole course.</li>
      <li><a href="glossary/"><strong>AI glossary</strong></a>: ${glossary.length} AI words explained simply.</li>
      <li><strong>XP, streaks and levels</strong>, and new outfits for Kai as you level up.</li></ul></section>
    <section><h2>For parents and teachers</h2><p>Family AI rules and conversation starters are in the <a href="parents/">guide for parents</a>. Teachers get a free <a href="#/teach">teacher pack</a>, with a printable worksheet, an answer key and a slide deck for every lesson, plus classroom activities and <a href="#/class">classroom mode</a>. Schools can read <a href="schools/">how it fits the Australian Framework for Generative AI in Schools</a>.</p></section>
    <section><h2>From the blog</h2><ul>${posts.map((p) => `<li><a href="blog/${p.slug}/">${esc(p.title)}</a>: ${esc(firstSentence(p.body))}</li>`).join("")}</ul></section>
    <section><h2>Common questions</h2><dl>
      <dt>Is AI Skills Lab free?</dt><dd>Yes. Every lesson, quiz, game and tool is free, with no ads.</dd>
      <dt>Do I need an account?</dt><dd>No. Your progress is saved in your browser. Signing in, with Google or an email address, is optional: it saves your progress to your account, and lets you write blog posts and join a class.</dd>
      <dt>Is it suitable for kids?</dt><dd>Yes. The Beginner level is written for younger learners, every lesson has a simple-words summary from Kai and can be read aloud, and community blog posts are reviewed before they appear.</dd>
      <dt>Does it work offline?</dt><dd>Yes. Install it as an app on a phone, tablet or computer, and the lessons, quizzes and Kai keep working without the internet.</dd>
      <dt>Who made it?</dt><dd>AI Skills Lab was designed and built by ${esc(AUTHOR)}.</dd>
    </dl></section>
  </div>`;
}
const swap = (html, name, inner) => html.replace(new RegExp(`(<!--${name}-->)[\\s\\S]*?(<!--/${name}-->)`), `$1${inner}$2`);
let index = readFileSync(new URL("index.html", DOCS), "utf8");
index = swap(index, "seo:jsonld", "\n  " + homeSchema.map(ld).join("\n  ") + "\n  ");
index = swap(index, "seo:lessons", lessonLinks(""));
index = swap(index, "seo:home", homeCopy());
index = swap(index, "theme-js", THEME_JS);
index = swap(index, "logo", LOGO);
index = swap(index, "theme-btn", THEME_BTN);
index = index.replace(/<link rel="icon"[^>]+>/, FAVICON);
writeFileSync(new URL("index.html", DOCS), index);

// Offline app: the files the service worker saves when it installs (the app shell, its modules, the 3D
// and QR libraries and Kai's pictures), and a version that changes whenever any of them does.
// Other pages are saved the first time they're visited. App icons aren't needed offline.
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(e.name + "/", dir)) : [new URL(e.name, dir).href.slice(DOCS.href.length)]));
export const SHELL = walk(DOCS)
  .filter((p) => /\.(js|css|webp|png|webmanifest|woff2)$/.test(p) && !/(^|\/)(sw\.js|og-image\.png|icon-[\w-]+\.png|apple-touch-icon\.png)$/.test(p) && !p.startsWith("vendor/firebase/")) // sign-in needs the internet anyway
  .sort();
const hash = createHash("sha256");
for (const p of ["index.html", ...SHELL]) hash.update(p).update(readFileSync(new URL(p, DOCS)));
const version = hash.digest("hex").slice(0, 12);
const sw = readFileSync(new URL("sw.js", DOCS), "utf8")
  .replace(/^const VERSION = .*\/\/ build:version$/m, `const VERSION = "${version}"; // build:version`)
  .replace(/^const PRECACHE = .*\/\/ build:precache$/m, `const PRECACHE = ${JSON.stringify(["./", ...SHELL])}; // build:precache`);
writeFileSync(new URL("sw.js", DOCS), sw);

// Security headers for Firebase Hosting (firebase.json). The Content-Security-Policy only lets the
// browser run the site's own scripts (plus the few inline ones, by their SHA-256 fingerprint, found in
// the built pages) and Google's sign-in code; data only goes to the site and Google's Firebase services.
// Pictures can be data: or blob: (teacher photos, the certificate picture). Nothing can frame the site.
export const INLINE_HASHES = [...new Set(walk(DOCS).filter((p) => p.endsWith(".html")).flatMap((p) =>
  [...readFileSync(new URL(p, DOCS), "utf8").matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`)))].sort();
export const CSP = [
  "default-src 'self'",
  `script-src 'self' ${INLINE_HASHES.join(" ")} https://apis.google.com https://www.gstatic.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://*.googleapis.com https://apis.google.com",
  "frame-src https://ai-skills-lab-ar26.firebaseapp.com https://accounts.google.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");
const SECURITY = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }, // the Google sign-in pop-up needs to talk back
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];
const FIREBASE_JSON = new URL("firebase.json", import.meta.url);
const fbConf = JSON.parse(readFileSync(FIREBASE_JSON, "utf8"));
fbConf.hosting.headers = [
  { source: "**", headers: [{ key: "Cache-Control", value: "no-cache" }, ...SECURITY] },
  { source: "**/*.ics", headers: [{ key: "Content-Type", value: "text/calendar; charset=utf-8" }] },
];
writeFileSync(FIREBASE_JSON, JSON.stringify(fbConf, null, 2) + "\n");

console.log(`built ${urls.length - 1} pages + sitemap.xml (${urls.length} URLs) + robots.txt + llms.txt, and sw.js (${SHELL.length + 1} files saved for offline, version ${version})`);
