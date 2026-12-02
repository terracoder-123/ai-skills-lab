// The teacher pack: a printable worksheet (with an answer key) and a slide deck for every lesson, built
// from the lesson content plus two discussion questions each. No DOM access at import time; app.js
// passes in md() and draws the pages.
import { lessons, levels, kids } from "./content.js";
import { esc, icon, ART, LOGO, KAI_FACE, FIGS } from "./visuals.js";

export const DISCUSS = {
  "ai-around-you": ["Which app did you use today that has AI inside it? What did the AI decide for you?", "A video app is built to keep you watching. What could you do to stay in charge of your time?"],
  "what-is-ai": ["A chatbot predicts the next word. Why can that make it sound sure even when it's wrong?", "What is one thing AI is great at, and one thing people can do that AI can't?"],
  "first-chat": ["What makes a question clear enough for AI to give a good answer?", "If the first answer isn't helpful, what follow-up question could you ask?"],
  "safe-use": ["Which kinds of information should never go into a chatbot, and why?", "A chatbot asks for your address so it can 'help you'. What would you do?"],
  "what-to-ask": ["Name a task where AI is a great helper, and one you'd keep for yourself or a trusted adult.", "Why shouldn't AI replace a doctor, a teacher or a parent for big decisions?"],
  "healthy-habits": ["How could you tell if you're using AI too much? What healthy limit would work for you?", "When you feel sad or worried, why is talking to a real person better than talking to a chatbot?"],
  craft: ["Take a weak prompt like 'write a story'. How would each part of CRAFT make it better?", "Which CRAFT part do you usually forget? What changes when you add it?"],
  iterate: ["Why is it often better to reply with one specific fix than to start a new chat?", "Write a follow-up message that makes an answer shorter and friendlier."],
  "fact-check": ["AI tells you a surprising fact. What are two ways to check if it's true?", "Why might AI invent a source or a quote? How would you spot it?"],
  "study-with-ai": ["What's the difference between AI helping you learn and AI doing your homework?", "How could you use AI to quiz yourself before a test?"],
  "photos-files-voice": ["Before you give AI a photo or a file, what should you check first?", "When could talking to AI out loud be more helpful than typing?"],
  "writing-with-ai": ["How can AI help with writing while the ideas and words stay yours?", "When should you say that AI helped with something you wrote?"],
  examples: ["Why does showing AI an example often work better than describing what you want?", "Think of a task where one good example would help AI match your style."],
  "big-tasks": ["How would you split a big project into smaller steps for AI to help with?", "Why is it useful to see the AI's reasoning step by step?"],
  "research-with-ai": ["How could you ask AI for different points of view on a topic?", "What makes a source trustworthy? How would you check one that AI suggests?"],
  "data-with-ai": ["Why should you double-check numbers and totals that AI gives you?", "What question about a table of data would you ask AI to help you answer?"],
  "images-voice-video": ["What clues can help you spot a fake picture, voice or video?", "Why is it wrong to make fake pictures or voices of real people?"],
  ethics: ["How could an AI end up treating some groups of people unfairly?", "What does it mean to use AI honestly at school or at work?"],
  templates: ["Which task do you repeat often that a reusable prompt could speed up?", "What would you put in custom instructions so AI answers the way you like?"],
  "custom-assistant": ["If you built your own AI helper, what job would it do and what rules would it follow?", "What should your helper never do, and how would you tell it?"],
  structured: ["Why is asking for a table, a list or a fixed format useful when you reuse the answer?", "Describe a simple workflow where one AI answer feeds into the next step."],
  "evaluate-output": ["What checklist would you use to decide if an AI answer is good enough?", "Why should a person always review AI work before it's used for something important?"],
  "ai-at-work": ["Which jobs do you think AI will help with most? Which skills will stay human?", "What would be a fair rule for using AI in a workplace?"],
  "pro-safety": ["What is prompt injection, and why is it a risk when AI reads web pages or emails?", "If an AI helper could take actions for you, what limits would you set?"],
};

const L = "ABCD";
const lvName = (l) => levels.find((v) => v.id === l.level).name;
const lines = (n) => `<div class="ws-lines">${"<i></i>".repeat(n)}</div>`;
// the weak prompt comes first on even lessons, second on odd ones, so the answer isn't always "B"
const pair = (l, i) => (i % 2 ? [["A", l.sim.good], ["B", l.sim.bad]] : [["A", l.sim.bad], ["B", l.sim.good]]);

// Australian Curriculum v9.0, Digital Technologies: the content descriptions the lessons link to, checked
// against ACARA's v9.0 curriculum. [year band, what the lessons connect to, true when the link is through one
// of ACARA's (optional) elaborations rather than the content description itself]
export const AC_URL = "https://v9.australiancurriculum.edu.au/f-10-curriculum/learning-areas/design-and-technologies_digital-technologies/";
export const CURRICULUM = {
  AC9TDI4P08: ["Years 3 and 4", "Using a password that's easy to remember but hard for others to guess"],
  AC9TDI4P09: ["Years 3 and 4", "What personal data is stored and shared online, and the risks"],
  AC9TDI6P06: ["Years 5 and 6", "Checking AI-generated content against reliable information", true],
  AC9TDI6P10: ["Years 5 and 6", "Digital footprints, and how personal data can be used to train generative AI"],
  AC9TDI8P01: ["Years 7 and 8", "Making sure the data an AI is trained on doesn't bias its output", true],
  AC9TDI8P02: ["Years 7 and 8", "Using AI to help analyse data, and checking its analysis", true],
  AC9TDI8P08: ["Years 7 and 8", "Comparing several AI outputs to choose the most suitable", true],
  AC9TDI8P10: ["Years 7 and 8", "The risks of AI-generated content and misinformation", true],
  AC9TDI8P11: ["Years 7 and 8", "Writing effective prompts, and refining output with follow-up prompts", true],
  AC9TDI8P12: ["Years 7 and 8", "Using AI to break a big task into steps", true],
  AC9TDI8P13: ["Years 7 and 8", "Phishing and other cyber security threats"],
  AC9TDI8P14: ["Years 7 and 8", "Digital footprints, recommendation algorithms, and the deepfake risk of sharing personal data"],
  AC9TDI10P10: ["Years 9 and 10", "Unintended consequences of AI, such as models trained on narrow data", true],
  AC9TDI10P11: ["Years 9 and 10", "Finding information with AI search features", true],
  AC9TDI10P12: ["Years 9 and 10", "Using AI assistants to plan and organise work", true],
  AC9TDI10P13: ["Years 9 and 10", "Cyber security threats, including prompt injection in generative AI", true],
};
// which lessons link to which content descriptions (lessons without a clear link have none)
export const LESSON_CODES = {
  "ai-around-you": ["AC9TDI8P14"],
  "safe-use": ["AC9TDI4P08", "AC9TDI4P09", "AC9TDI6P10", "AC9TDI8P13"],
  "what-to-ask": ["AC9TDI4P09"],
  "fact-check": ["AC9TDI6P06"],
  "photos-files-voice": ["AC9TDI6P10", "AC9TDI8P14"],
  craft: ["AC9TDI8P11"],
  iterate: ["AC9TDI8P11"],
  examples: ["AC9TDI8P11"],
  "big-tasks": ["AC9TDI8P12"],
  "research-with-ai": ["AC9TDI10P11"],
  "data-with-ai": ["AC9TDI8P02"],
  "images-voice-video": ["AC9TDI8P10", "AC9TDI8P14"],
  ethics: ["AC9TDI8P01", "AC9TDI10P10"],
  "evaluate-output": ["AC9TDI8P08"],
  "ai-at-work": ["AC9TDI10P12"],
  "pro-safety": ["AC9TDI10P13"],
};
export const codesFor = (id) => LESSON_CODES[id] || [];

// Quick activities that go with any lesson (shown under the lesson list)
export const ACTIVITIES = [
  ["Fact or fiction", "Ask a chatbot a question with a known answer. Students check it against the textbook and mark what's right and wrong."],
  ["Prompt makeover", "Give students a vague prompt. In pairs, they rewrite it using CRAFT and compare the results."],
  ["Spot the fake", "Show a mix of real and AI-generated images from a media literacy resource. Students explain their reasoning."],
  ["AI policy debate", "Should students be allowed to use AI for homework? Teams argue both sides, then write class rules together."],
  ["Safe or Not?", "Play the game on this site as a class and discuss each answer."],
];

// ----- the teacher pack index -----
export function indexHtml(head) {
  return `
  ${head("Teacher pack", `Free, ready-to-use classroom material for all ${lessons.length} lessons: a printable worksheet with an answer key, and slides you can present from any browser.`, "family", "For teachers")}
  <ol class="teach-how">
    <li><span>${icon("slides", 22)}</span><b>Present</b>Open a lesson's slides on the classroom screen. Use the arrow keys, and reveal quiz answers when you're ready.</li>
    <li><span>${icon("print", 22)}</span><b>Print</b>Hand out the worksheet, or save it as a PDF. The answer key prints on its own page.</li>
    <li><span>${icon("chat", 22)}</span><b>Talk</b>Finish with the two discussion questions. Pupils can practise more in the free course.</li>
  </ol>
  ${levels.map((v, n) => `
  <section class="teach-level">
    <h2><span class="tag lvl ${v.id}">Level ${n + 1}</span> ${v.name}</h2>
    <div class="teach-list">${lessons.filter((l) => l.level === v.id).map((l) => `
      <div class="card teach-row lvl ${l.level}">
        <span class="num">${String(lessons.indexOf(l) + 1).padStart(2, "0")}</span>
        <span class="t"><b>${esc(l.title)}</b><small>${l.mins} min lesson · ${l.quiz.length} quiz questions${codesFor(l.id).length ? ` · ${codesFor(l.id).join(", ")}` : ""}</small></span>
        <a class="btn small" href="#/teach/${l.id}">${icon("doc", 16)} Worksheet</a>
        <a class="btn small primary" href="#/teach/${l.id}/slides">${icon("slides", 16)} Slides</a>
      </div>`).join("")}
    </div>
  </section>`).join("")}
  <section class="teach-acts">
    <h2>Classroom activities</h2>
    <p class="muted">Quick activities that go with any lesson.</p>
    <ul>${ACTIVITIES.map(([t, d]) => `<li><b>${t}</b>${esc(d)}${t === "Safe or Not?" ? ` <a href="#/game">Open the game</a>` : ""}</li>`).join("")}</ul>
    <p class="muted small">The codes next to each lesson are Australian Curriculum v9.0 Digital Technologies content descriptions, and they're printed on the worksheets too. The lessons also support the Digital Literacy, Critical and Creative Thinking, and Ethical Understanding general capabilities. <a href="schools/">See the full curriculum and framework links</a>.</p>
  </section>`;
}

// ----- printable worksheet -----
export function worksheetHtml(l, site) {
  const i = lessons.indexOf(l), ab = pair(l, i);
  const better = ab.find(([, s]) => s === l.sim.good)[0];
  return `
  <div class="ws-bar no-print">
    <a class="btn small" href="#/teach">← Teacher pack</a>
    <a class="btn small" href="#/teach/${l.id}/slides">${icon("slides", 16)} Slides</a>
    <button class="btn small primary" id="ws-print" type="button">${icon("print", 16)} Print or save as PDF</button>
  </div>
  <article class="sheet" aria-label="Worksheet: ${esc(l.title)}">
    <header class="ws-head">
      <div class="ws-brand">${LOGO}<span>AI Skills Lab · Worksheet</span></div>
      <div class="ws-meta">Lesson ${i + 1} of ${lessons.length} · ${lvName(l)} · ${l.mins} min</div>
    </header>
    <h1>${esc(l.title)}</h1>
    <p class="ws-intro">${esc(l.intro)}</p>
    ${codesFor(l.id).length ? `<p class="ws-ac"><b>Australian Curriculum v9.0:</b> ${codesFor(l.id).map((c) => `${c} (${CURRICULUM[c][1][0].toLowerCase() + CURRICULUM[c][1].slice(1)})`).join("; ")}</p>` : ""}
    <div class="ws-name"><span>Name</span><span>Class</span><span>Date</span></div>

    <section class="ws-sec"><h2><b>1</b> In simple words</h2><p class="ws-simple">${esc(kids[l.id] || l.intro)}</p></section>
    <section class="ws-sec"><h2><b>2</b> Key ideas</h2><ul>${l.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
    <section class="ws-sec"><h2><b>3</b> Which prompt is better?</h2>
      <div class="ws-pair">${ab.map(([k, s]) => `<div class="ws-prompt"><b>${k}</b><p>${esc(s.prompt)}</p></div>`).join("")}</div>
      <p class="ws-ask">Circle the better prompt. Write one reason why it gets a more useful answer:</p>${lines(2)}
    </section>
    <section class="ws-sec"><h2><b>4</b> Quiz</h2>
      <ol class="ws-quiz">${l.quiz.map((q) => `<li><p>${esc(q.q)}</p><ul>${q.options.map((o, k) => `<li><b>${L[k]}</b> ${esc(o)}</li>`).join("")}</ul></li>`).join("")}</ol>
    </section>
    <section class="ws-sec"><h2><b>5</b> Try it</h2><p>${esc(l.tryIt)}</p><p class="ws-ask">What happened? What did you learn?</p>${lines(3)}</section>
    <section class="ws-sec"><h2><b>6</b> Talk about it</h2><ol class="ws-talk">${(DISCUSS[l.id] || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ol></section>
    <footer class="ws-foot">Free from AI Skills Lab · ${esc(site)} · Lesson online: ${esc(site)}/lesson/${l.id}/</footer>
  </article>

  <article class="sheet ws-key" aria-label="Answer key: ${esc(l.title)}">
    <header class="ws-head">
      <div class="ws-brand">${LOGO}<span>AI Skills Lab · Answer key</span></div>
      <div class="ws-meta">For the teacher · Lesson ${i + 1}: ${esc(l.title)}</div>
    </header>
    <section class="ws-sec"><h2><b>3</b> Which prompt is better?</h2>
      <p><strong>Prompt ${better}</strong> is better. ${esc(l.sim.good.note)}</p>
      <p class="ws-note">Why the other one is weaker: ${esc(l.sim.bad.note)}</p>
    </section>
    <section class="ws-sec"><h2><b>4</b> Quiz answers</h2>
      <ol class="ws-quiz key">${l.quiz.map((q) => `<li><p>${esc(q.q)}</p><p><strong>${L[q.answer]}: ${esc(q.options[q.answer])}</strong></p><p class="ws-note">${esc(q.why)}</p></li>`).join("")}</ol>
    </section>
    <section class="ws-sec"><h2><b>6</b> Talking points</h2>
      <p>Any thoughtful answer counts. Steer the discussion back to the key ideas:</p>
      <ul>${l.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </section>
    <footer class="ws-foot">Free from AI Skills Lab · ${esc(site)}</footer>
  </article>`;
}

// ----- slides -----
export function slidesFor(l, md) {
  const i = lessons.indexOf(l), ab = pair(l, i);
  const S = [];
  S.push({ cls: "s-title", html: `<p class="s-kicker">Lesson ${i + 1} of ${lessons.length} · ${lvName(l)}</p><h1>${esc(l.title)}</h1><p class="s-lead">${esc(l.intro)}</p><div class="s-art">${ART[l.level]}</div><p class="s-brand">AI Skills Lab</p>` });
  if (kids[l.id]) S.push({ cls: "s-simple", html: `<div class="s-bit">${KAI_FACE}</div><h2>Kai says, in simple words</h2><p class="s-big">${esc(kids[l.id])}</p>` });
  for (const s of l.sections) S.push({ cls: "s-sec", html: `<h2>${esc(s.h)}</h2><div class="s-body">${md(s.body)}${FIGS[l.id + "|" + s.h]?.() || ""}</div>` });
  S.push({ cls: "s-pair", html: `<h2>Which prompt is better?</h2><div class="s-cols">${ab.map(([k, s]) => `<div class="s-prompt" data-good="${s === l.sim.good}"><b>${k}</b><p>${esc(s.prompt)}</p><p class="s-why">${esc(s.note)}</p></div>`).join("")}</div><p class="s-hint">Ask the class, then press <kbd>R</kbd> or tap <b>Reveal</b>.</p>`, reveal: true });
  l.quiz.forEach((q, n) => S.push({ cls: "s-quiz", html: `<p class="s-kicker">Quiz · Question ${n + 1} of ${l.quiz.length}</p><h2>${esc(q.q)}</h2><ol class="s-opts">${q.options.map((o, k) => `<li data-right="${k === q.answer}"><b>${L[k]}</b>${esc(o)}</li>`).join("")}</ol><p class="s-why">${esc(q.why)}</p>`, reveal: true }));
  S.push({ cls: "s-try", html: `<h2>Try it</h2><p class="s-big">${esc(l.tryIt)}</p>` });
  S.push({ cls: "s-keys", html: `<h2>Key takeaways</h2><ul class="s-list">${l.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` });
  if (DISCUSS[l.id]) S.push({ cls: "s-talk", html: `<h2>Talk about it</h2><ol class="s-list">${DISCUSS[l.id].map((d) => `<li>${esc(d)}</li>`).join("")}</ol>` });
  const next = lessons[i + 1];
  S.push({ cls: "s-end", html: `<h2>Well done!</h2><p class="s-lead">Practise this lesson's quiz, the Safe or Not game and the daily challenge in the free AI Skills Lab course.</p>${next ? `<p class="s-next">Next lesson: <b>${esc(next.title)}</b></p>` : ""}` });
  return S;
}
