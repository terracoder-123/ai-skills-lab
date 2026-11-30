// Generates crawlable, shareable HTML pages for search engines from the course content.
// Run after any content change:  node build.mjs   (then node test.mjs, then deploy)
// ponytail: pages for deleted lessons/posts are not removed; delete their folders by hand if that ever happens.
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { AUTHOR, AUTHOR_URL, INSTAGRAM, levels, lessons, posts, kids } from "./docs/content.js";
import { glossary, parents, library, game } from "./docs/extras.js";
import { esc, md, simBlock, HOME, AUDIENCE, RULES, STORY } from "./docs/app.js";
import { ART, KAI_FACE, FIGS, cover, LOGO, LOGO_FLAT, THEME_BTN } from "./docs/visuals.js";
import { REMINDERS } from "./docs/daily.js";

export const BASE = "https://ai-skills-lab.online"; // canonical host (ai-skills-lab-ar26.web.app and GitHub Pages are mirrors)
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
const FONTS = INDEX.match(/<link rel="preload" as="style" href="https:\/\/fonts\.googleapis\.com[^>]+>\s*<noscript>.*?<\/noscript>/)[0]; // same fonts as the app, loaded without blocking the first paint

function footer(pre) {
  return `
  <footer class="foot">
    <div class="wrap">
      ${lessonLinks(pre)}
      <nav class="foot-links" aria-label="Footer">
        <a href="${pre}#/learn">Course</a><a href="${pre}#/practice">Practice</a><a href="${pre}#/game">Safe or Not?</a><a href="${pre}prompts/">Prompt Library</a><a href="${pre}glossary/">Glossary</a><a href="${pre}ai-for-kids/">AI for kids</a><a href="${pre}parents/">Parents &amp; Teachers</a><a href="${pre}#/teach">Teacher pack</a><a href="${pre}#/class">Classes</a><a href="${pre}#/blog">Blog</a>
      </nav>
      <a class="social-ig" href="${INSTAGRAM}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg><span>Follow Kai on Instagram <b>@kai_ai_tutor</b></span></a>
      <p class="muted small">Free to use. Lessons are general guidance, not professional advice.</p>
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

function page({ path, title, desc, type = "article", body, schema, image = `${BASE}/og-image.png` }) {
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
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  ${FONTS}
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
        <span>AI Skills <span class="grad">Lab</span></span>
      </a>
      <nav class="nav" aria-label="Main">
        <a href="${pre}">Home</a><a href="${pre}#/learn">Course</a><a href="${pre}#/practice">Practice</a><a href="${pre}#/tutor">Talk to Kai</a><a href="${pre}#/blog">Blog</a><a href="${pre}parents/">For Parents</a>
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
      <aside class="callout"><strong>Key takeaways</strong><ul>${l.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></aside>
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
  title: "Free AI prompt library: copy-ready prompts for study, writing and work",
  desc: `${promptTotal} free, copy-ready AI prompts for students, parents, teachers and professionals, for study, writing, work, research, creativity and family. Fill in the [BRACKETS] and paste into any AI chatbot.`,
  schema: [{ "@type": "CollectionPage", name: "AI Skills Lab prompt library", description: `${promptTotal} free, copy-ready AI prompts with [BRACKETS] to fill in.`, url: `${BASE}/prompts/`, inLanguage: "en-AU", isPartOf: { "@type": "WebSite", name: SITE, url: `${BASE}/` }, hasPart: library.flatMap((c) => c.items.map(([t, p]) => ({ "@type": "CreativeWork", name: t, text: p, genre: c.cat }))) }],
  body: (pre) => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Copy · Fill · Paste</p><h1 class="split">Prompt Library</h1><p class="lead">${promptTotal} ready-made prompts for study, writing, work, research, creativity and family. Copy one, replace the [BRACKETS] with your own details, and paste it into any AI tool.</p><a class="btn primary" href="${pre}#/library">Open the interactive library</a></div><div class="head-art">${ART.practice}</div></section>
    <aside class="callout"><strong>Safety reminder</strong><p>Never put passwords, ID numbers or other people's private details into the brackets.</p></aside>
    ${library.map((c) => `<h2>${esc(c.cat)}</h2><div class="grid3">${c.items.map(([t, p]) => `<div class="card lib-card"><h3>${esc(t)}</h3><div class="prompt-box"><pre>${esc(p)}</pre></div></div>`).join("")}</div>`).join("")}
    <aside class="callout try"><strong>Want to write your own?</strong><p>The free course teaches the CRAFT formula, so your prompts work first time.</p><a class="btn small" href="${pre}lesson/craft/">Learn the CRAFT formula</a></aside>`,
}));

// Parents & teachers
urls.push(page({
  path: "parents/",
  title: "AI safety for parents and teachers",
  desc: parents.lead,
  schema: [{ "@type": "Article", headline: parents.title, description: parents.lead, author, inLanguage: "en-AU" }],
  body: (pre) => `
    <section class="page-head with-art"><div><p class="eyebrow" data-decode>Parents and teachers</p><h1 class="split">${parents.title}</h1><p class="lead">${parents.lead}</p></div><div class="head-art">${ART.family}</div></section>
    <a class="card teach-promo" href="${pre}#/teach"><span><b>Teacher pack</b><small>A printable worksheet with an answer key, and slides to present, for every one of the ${lessons.length} lessons. Free.</small></span><span class="arr">→</span></a>
    <a class="card teach-promo" href="${pre}#/class"><span><b>Classroom mode</b><small>Start a class, share a code, and see each student's lessons passed, XP and last activity. Free.</small></span><span class="arr">→</span></a>
    <a class="card teach-promo" href="${pre}ai-for-kids/"><span><b>AI for kids</b><small>Where to start with a child: what AI is in simple words, the 5 golden rules, the Beginner lessons and a game to play together.</small></span><span class="arr">→</span></a>
    <article class="lesson doc">${md(parents.body)}</article>`,
}));

// AI for kids: one page for parents (and kids) searching for a safe way to learn about AI
const beginner = lessons.filter((l) => l.level === "beginner");
const KIDS_POSTS = ["is-chatgpt-safe-for-kids", "what-age-can-kids-use-ai", "how-to-explain-ai-to-a-child", "family-rules-for-ai-homework", "fun-ways-kids-learn-with-ai", "talking-to-kids-about-ai"]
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
        <p>The <a href="${pre}parents/">guide for parents and teachers</a> has family AI rules and conversation starters, and the free <a href="${pre}#/teach">teacher pack</a> has a printable worksheet with an answer key, and a slide deck, for every lesson.</p></section>
      <section><h2>Questions parents ask</h2>${KIDS_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}</section>
      <aside class="callout try"><strong>Ready to start?</strong><p>The first lesson takes ${beginner[0].mins} minutes, and there's nothing to sign up for.</p><a class="btn primary small" href="${pre}lesson/${beginner[0].id}/">Start the first lesson</a></aside>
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
${item("AI safety for parents and teachers", "parents/", "family AI rules, conversation starters and classroom activities, plus a free teacher pack")}

${levels.map((v) => `## ${v.name} lessons: ${v.blurb}
${lessons.filter((l) => l.level === v.id).map((l) => item(l.title, `lesson/${l.id}/`, `${l.intro} (${l.mins} min)`)).join("\n")}`).join("\n\n")}

## Practice and reference
${item("Prompt Library", "prompts/", `${library.reduce((n, c) => n + c.items.length, 0)} copy-ready prompts for study, writing, work, research, creativity and family`)}
${item("AI glossary", "glossary/", `${glossary.length} AI words explained simply`)}

## Blog
${posts.map((p) => item(p.title, `blog/${p.slug}/`, firstSentence(p.body))).join("\n")}

## Optional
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
    <section class="page-head"><p class="eyebrow">${esc(HOME.tag)}</p><h1>Learn to use AI safely and smartly</h1><p class="lead">${esc(HOME.lead)}</p>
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
    <section><h2>For parents and teachers</h2><p>Family AI rules, conversation starters and classroom activities are in the <a href="parents/">guide for parents and teachers</a>. The free teacher pack has a printable worksheet with an answer key, and a slide deck, for every lesson.</p></section>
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
  .filter((p) => /\.(js|css|webp|png|webmanifest)$/.test(p) && !/(^|\/)(sw\.js|og-image\.png|icon-[\w-]+\.png|apple-touch-icon\.png)$/.test(p) && !p.startsWith("vendor/firebase/")) // sign-in needs the internet anyway
  .sort();
const hash = createHash("sha256");
for (const p of ["index.html", ...SHELL]) hash.update(p).update(readFileSync(new URL(p, DOCS)));
const version = hash.digest("hex").slice(0, 12);
const sw = readFileSync(new URL("sw.js", DOCS), "utf8")
  .replace(/^const VERSION = .*\/\/ build:version$/m, `const VERSION = "${version}"; // build:version`)
  .replace(/^const PRECACHE = .*\/\/ build:precache$/m, `const PRECACHE = ${JSON.stringify(["./", ...SHELL])}; // build:precache`);
writeFileSync(new URL("sw.js", DOCS), sw);

console.log(`built ${urls.length - 1} pages + sitemap.xml (${urls.length} URLs) + robots.txt + llms.txt, and sw.js (${SHELL.length + 1} files saved for offline, version ${version})`);
