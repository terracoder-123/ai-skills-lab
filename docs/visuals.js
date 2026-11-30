// Pictures (original inline SVG doodles), charts and small helpers. No DOM access at import time.
// Icons and doodles wobble slightly through the "sketch" filter defined in each page, so they look hand-drawn.

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const $ = (s) => document.querySelector(s);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Line icons (shared by pages, diagrams and charts) ----------
const ICON = {
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  ask: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 16.5h.01"/>',
  spark: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  medal: '<circle cx="12" cy="8" r="5"/><path d="M8.5 12.5L7 21l5-3 5 3-1.5-8.5"/>',
  game: '<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 11v3M5.5 12.5h3M15.5 12h.01M18 13.5h.01"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  wand: '<path d="M15 4V2M15 10V8M11 6h2M17 6h2M3 21l12-12"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  student: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
  users: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  volume: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5h.01"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.3 1.7-2 3-2s2.4.7 3 2M14 10h4M14 13h3"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16.5h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
  pencil: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v.01M14 21h.01M17.5 21H21v-3.5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><path d="M12 19h.01"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10 8l4 2-4 2z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  print: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
};
export const icon = (k, s = 24, cls = "") =>
  `<svg class="${cls}" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${s < 18 ? 2.6 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s < 18 ? ICON[k] : `<g filter="url(#sketch)">${ICON[k]}</g>`}</svg>`;

// ---------- Lesson diagrams ----------
const flow = (steps, caption, tone = "") => `
  <figure class="fig flow ${tone}">
    <ol>${steps.map(([ic, t, s], i) => `<li style="--d:${i * 0.12}s"><span class="fic">${icon(ic, 22)}</span><b>${t}</b>${s ? `<small>${s}</small>` : ""}</li>`).join("")}</ol>
    ${caption ? `<figcaption>${caption}</figcaption>` : ""}
  </figure>`;

const grid = (items, caption, tone = "") => `
  <figure class="fig igrid ${tone}">
    <ul>${items.map(([ic, t], i) => `<li style="--d:${i * 0.06}s"><span class="fic">${icon(ic, 22)}${tone === "no" ? `<i class="ban">${icon("x", 10)}</i>` : ""}</span>${t}</li>`).join("")}</ul>
    ${caption ? `<figcaption>${caption}</figcaption>` : ""}
  </figure>`;

const CRAFT = [["C", "Context", "Who it's for, what's going on"], ["R", "Role", "Who the AI should act as"], ["A", "Ask", "The task, starting with a verb"], ["F", "Format", "Bullets, table, word count"], ["T", "Tone & limits", "Style and boundaries"]];

// Keyed "lessonId|section heading"; test.mjs checks every key still matches a real section.
export const FIGS = {
  "ai-around-you|Where you meet AI every day": () => grid([["video", "Video and music apps"], ["map", "Maps and traffic"], ["camera", "Phone cameras"], ["mic", "Voice assistants"], ["mail", "Spam filters"], ["keyboard", "Autocorrect"], ["chat", "Chatbots"]], "Everyday places where AI is working behind the scenes"),
  "what-is-ai|How a chatbot writes": () => flow([["pencil", "Your message", "The prompt you type"], ["robot", "Predict", "The model guesses a likely next word"], ["layers", "Repeat", "Word after word, very fast"], ["chat", "Reply", "Fluent, but not fact-checked"]], "How a chatbot builds its answer"),
  "safe-use|Rule 1: Treat every chat as if a stranger could read it": () => grid([["lock", "Passwords and codes"], ["card", "Bank and card numbers"], ["id", "NIC, passport, licence"], ["home", "Your home address"], ["chat", "Other people's messages"], ["folder", "Unapproved work files"]], "Never paste these into any AI chat", "no"),
  "what-to-ask|A quick test before you ask": () => flow([["ask", "Would a wrong answer matter?", "If yes, plan to check it"], ["eye", "Would I be fine if this chat were public?", "If no, remove private parts"], ["check", "Ask away", "Then review the reply"]], "The two-question test"),
  "craft|The five parts": () => `<figure class="fig craftfig"><ol>${CRAFT.map(([l, t, s], i) => `<li style="--d:${i * 0.1}s"><span class="cl">${l}</span><b>${t}</b><small>${s}</small></li>`).join("")}</ol><figcaption>CRAFT: five parts of a clear prompt</figcaption></figure>`,
  "iterate|Follow-ups that work": () => flow([["pencil", "Prompt", "Your first request"], ["chat", "Draft", "The first reply"], ["wand", "Refine", "Shorter? Simpler? 3 options?"], ["check", "Done", "The answer you actually need"]], "Treat the first reply as a draft"),
  "fact-check|How to check quickly": () => flow([["chat", "AI answer", "Names, numbers, quotes"], ["search", "Find the source", "Open every link"], ["globe", "Compare", "Official or trusted site"], ["check", "Decide", "Use it, fix it, or drop it"]], "A one-minute fact-check"),
  "study-with-ai|Five study moves that work": () => grid([["ask", "Explain it simply"], ["trophy", "Quiz me"], ["search", "Find my gaps"], ["layers", "Make flashcards"], ["calendar", "Plan revision"]], "Five ways AI helps you learn without doing the work for you"),
  "big-tasks|Chain small prompts": () => flow([["search", "Research", "Gather facts"], ["list", "Outline", "Agree the plan"], ["pencil", "Draft", "One section at a time"], ["wand", "Edit", "Review and fact-check"]], "Big tasks as a chain of small prompts"),
  "images-voice-video|How to spot a fake": () => grid([["eye", "Check hands, text, ears"], ["sun", "Do shadows match?"], ["mic", "Robotic voice?"], ["link", "Who posted it first?"], ["search", "Reverse image search"], ["clock", "Pause before sharing"]], "Six checks before you believe or share"),
  "structured|Build a workflow": () => flow([["spark", "Brainstorm"], ["list", "Outline"], ["pencil", "Draft"], ["trophy", "Critique"], ["check", "Edit and check"]], "AI speeds up each step. You decide between them."),
  "ai-at-work|Work rules that keep you out of trouble": () => grid([["shield", "Approved tools only"], ["lock", "No customer data"], ["search", "Check every number"], ["users", "Say when AI helped"], ["briefcase", "You own the result"]], "Five rules for AI at work"),
  "first-chat|Step 3: Read, question, follow up": () => flow([["pencil", "Ask", "Start with something you can check"], ["chat", "Read", "The whole reply, slowly"], ["ask", "Question", "Follow up and ask what it's unsure of"], ["search", "Check", "Confirm one fact elsewhere"]], "Your first conversation in four steps"),
  "healthy-habits|Keep your own brain in the game": () => grid([["clock", "Set a time limit"], ["users", "Talk to real people"], ["pencil", "Try it yourself first"], ["sun", "Screens off before bed"]], "Four healthy AI habits"),
  "photos-files-voice|Check the picture before you share it": () => grid([["users", "Faces"], ["student", "School uniforms or badges"], ["home", "House numbers"], ["map", "Location data"], ["chat", "Messages on screens"], ["card", "Cards and documents"]], "Check photos for these before you upload", "no"),
  "writing-with-ai|Where AI helps most": () => flow([["spark", "Ideas", "Get unstuck"], ["list", "Outline", "Plan the structure"], ["pencil", "You write", "Your words, your voice"], ["wand", "AI feedback", "Suggestions, not rewrites"], ["check", "You decide", "Keep only what fits"]], "You write, AI coaches"),
  "research-with-ai|Always go to the source": () => flow([["ask", "Overview", "Ask AI for key ideas and terms"], ["search", "Find sources", "Search trusted sites"], ["doc", "Read the original", "Who wrote it, and when?"], ["users", "Compare views", "More than one side"], ["pencil", "Write it up", "In your own words, cited"]], "Research the smart way"),
  "data-with-ai|Good jobs for AI with data": () => grid([["doc", "Explain a table"], ["keyboard", "Write formulas"], ["layers", "Pick the right chart"], ["wand", "Clean messy data"], ["search", "Spot patterns"]], "Five good data jobs for AI"),
  "custom-assistant|What a custom assistant is": () => flow([["pencil", "Instructions", "Role, steps, style, limits"], ["doc", "Safe files", "Nothing private"], ["search", "Test", "Normal and tricky questions"], ["users", "Share carefully", "Only when it's ready"]], "Setting up a custom assistant"),
  "evaluate-output|Decide what good looks like": () => flow([["list", "Set criteria"], ["pencil", "Prompt"], ["layers", "Compare versions"], ["search", "Red-team"], ["check", "Decide"]], "A professional quality loop"),
  "pro-safety|What is prompt injection?": () => flow([["globe", "Web page", "Hides an instruction aimed at AI"], ["robot", "AI reads it", "Can't always tell content from commands"], ["alert", "Hijacked answer", "Pushes a link, download or payment"]], "How prompt injection works", "danger"),
};

// ---------- Illustrations: ink doodles on paper colours ----------
const INK = "#221d17", PAPER = "#fffdf8", YEL = "#ffe58f", SUN = "#f6c445", PINK = "#ffd3c4", MINT = "#cfeac4", SKY = "#d4e6f7", CORAL = "#e2603f";
const art = (body, vb = "0 0 200 140") =>
  `<svg class="art" viewBox="${vb}" aria-hidden="true"><g filter="url(#sketch)" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const star = (x, y, s, fill) =>
  `<path d="M${x} ${y - s}l${s * 0.3} ${s * 0.7} ${s * 0.7} ${s * 0.3}-${s * 0.7} ${s * 0.3}-${s * 0.3} ${s * 0.7}-${s * 0.3}-${s * 0.7}-${s * 0.7}-${s * 0.3} ${s * 0.7}-${s * 0.3}z" fill="${fill}" stroke-width="2"/>`;
const hand = (x, y, text, size = 20, fill = INK) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Caveat, cursive" font-size="${size}" font-weight="700" fill="${fill}" stroke="none">${text}</text>`;

export const ART = {
  // a first chat: a question, an answer, and a little safety shield
  beginner: art(`
    <path d="M30 26h74a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12H62L46 88V74H30a12 12 0 0 1-12-12V38a12 12 0 0 1 12-12z" fill="${PAPER}"/>
    <circle cx="48" cy="50" r="4" fill="${INK}" stroke="none"/><circle cx="64" cy="50" r="4" fill="${INK}" stroke="none"/><circle cx="80" cy="50" r="4" fill="${INK}" stroke="none"/>
    <path d="M100 72h62a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12h-6v12l-14-12h-42a12 12 0 0 1-12-12V84a12 12 0 0 1 12-12z" fill="${YEL}"/>
    ${hand(131, 100, "Hi there!", 21)}
    <path d="M164 14l14 5v10c0 9-6 14-14 17-8-3-14-8-14-17V19z" fill="${MINT}"/><path d="M158 29l4 4 8-8" fill="none"/>`),
  // a prompt written on an index card, and the pencil that wrote it
  intermediate: art(`
    <g transform="rotate(-4 88 70)">
      <rect x="28" y="24" width="112" height="94" rx="6" fill="${PAPER}"/>
      ${hand(66, 46, "my prompt", 18, "#b4452a")}
      <path d="M42 62h82M42 78h82M42 94h82M42 110h60" stroke="#d2c4ac" stroke-width="2"/>
      <path d="M42 60h20M68 60h30M42 76h36M84 76h14M42 92h46" stroke-width="2.4"/>
    </g>
    <path d="M160 24l16 16-52 52-16-16z" fill="${SUN}"/><path d="M108 76l16 16-22 7z" fill="${PAPER}"/><path d="M103 95l-1 4 4-1" fill="${INK}"/>
    <path d="M160 24l7-7 16 16-7 7" fill="${PINK}"/>
    ${star(182, 84, 7, YEL)}`),
  // steps going up, each one ticked
  advanced: art(`
    <path d="M18 126V112h40V88h40V64h40V40h42v86z" fill="${SKY}"/>
    ${[[38, 100], [78, 76], [118, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${MINT}"/><path d="M${x - 5} ${y}l3.5 3.5 6-7" fill="none"/>`).join("")}
    ${star(159, 26, 11, SUN)}
    <path d="M30 22c8-6 14 4 22-2" fill="none" stroke-width="2"/>`),
  // a shield with a lock, and a couple of sparkles
  pro: art(`
    <path d="M100 18l40 14v30c0 28-17 44-40 52-23-8-40-24-40-52V32z" fill="${YEL}"/>
    <path d="M90 66v-8a10 10 0 0 1 20 0v8" fill="none"/>
    <rect x="84" y="64" width="32" height="26" rx="5" fill="${CORAL}"/><circle cx="100" cy="75" r="3" fill="${INK}" stroke="none"/><path d="M100 77v6"/>
    ${star(40, 40, 9, PINK)}${star(162, 100, 8, MINT)}
    <path d="M150 30c6-6 12 2 18-4" fill="none" stroke-width="2"/>`),
  // practice: a game controller and stars
  practice: art(`
    <path d="M70 48h60c20 0 32 16 32 34s-10 30-22 30c-10 0-14-10-22-10H82c-8 0-12 10-22 10-12 0-22-12-22-30s12-34 32-34z" fill="${PINK}"/>
    <path d="M70 70v20M60 80h20" stroke-width="3"/>
    <circle cx="124" cy="74" r="5" fill="${SUN}"/><circle cx="138" cy="86" r="5" fill="${MINT}"/>
    ${star(36, 34, 9, YEL)}${star(170, 28, 7, SKY)}`),
  // parents & teachers: an open book with a heart
  family: art(`
    <path d="M100 42c-20-12-46-12-62-4v74c16-8 42-8 62 4z" fill="${PAPER}"/>
    <path d="M100 42c20-12 46-12 62-4v74c-16-8-42-8-62 4z" fill="${SKY}"/>
    <path d="M52 60h34M52 72h34M52 84h26M114 60h34M114 72h34M114 84h26" stroke-width="2"/>
    <path d="M100 30c-6-10-22-6-18 6 3 7 18 14 18 14s15-7 18-14c4-12-12-16-18-6z" fill="${CORAL}"/>`),
};

// The site's logo: a speech bubble with a tick, on a sunny dot (also used on worksheets)
export const LOGO = '<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><path d="M16.4 2.6c7.4.2 13.2 5.7 13 13.3-.2 7.5-6.1 13.6-13.6 13.5C8.3 29.3 2.4 23.4 2.6 15.8 2.8 8.3 8.9 2.4 16.4 2.6z" fill="#f6c445"/><path d="M8.6 10.4c.1-1.5 1.2-2.5 2.7-2.5l9.4.1c1.5 0 2.6 1.2 2.5 2.7l-.1 6.1c0 1.4-1.2 2.5-2.6 2.5h-4.6l-4.2 3.6.1-3.6h-.7c-1.5 0-2.6-1.2-2.6-2.7z" fill="#fffdf8" stroke="#221d17" stroke-width="1.8" stroke-linejoin="round"/><path d="M12.6 13.7l2.3 2.2 4.3-4.6" fill="none" stroke="#b4452a" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Kai's face in a little circle, for "In simple words" boxes and slides
export const KAI_FACE = '<span class="kai-face" aria-hidden="true"></span>';

// A paper cover for each blog post: a coloured sheet, a few doodles and the post's own picture
const COVER_BG = [YEL, PINK, MINT, SKY, "#ffdcae"];
const COVER_ICON = { "why-i-built-ai-skills-lab": "pencil", "before-you-paste-anything": "lock", "ask-ai-for-questions": "ask", "ai-will-be-confidently-wrong": "alert", "prompting-is-clear-thinking": "spark", "talking-to-kids-about-ai": "users", "spotting-fakes-is-a-skill": "eye" };
const COVER_ICONS = ["chat", "spark", "book", "shield", "search", "pencil"];
export function cover(seed) {
  let n = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
  const bg = COVER_BG[(r() * COVER_BG.length) | 0], ic = COVER_ICON[seed] || COVER_ICONS[(r() * COVER_ICONS.length) | 0];
  const squig = (x, y) => `<path d="M${x} ${y}c12-10 24 10 36 0s24 10 36 0 24 10 36 0" stroke-opacity=".28" stroke-width="3"/>`;
  return `<svg class="cover" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="200" fill="${bg}"/>
    <g filter="url(#sketch)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
      ${squig(18 + ((r() * 30) | 0), 34 + ((r() * 20) | 0))}${squig(270 - ((r() * 30) | 0), 158 + ((r() * 18) | 0))}
      <circle cx="${330 + ((r() * 30) | 0)}" cy="${40 + ((r() * 20) | 0)}" r="15" stroke-opacity=".3" stroke-width="3" stroke-dasharray="1 8"/>
      <path d="M58 148l9 4M72 136l-2 10M54 132l9 3" stroke-opacity=".35" stroke-width="3"/>
      <circle cx="200" cy="100" r="54" fill="${PAPER}" stroke-width="3"/>
      <g transform="translate(164 64) scale(3)" stroke-width="1.6">${ICON[ic]}</g>
    </g></svg>`;
}

// Badge medal
export const medal = (on) => `<svg viewBox="0 0 40 48" width="40" height="48" aria-hidden="true"><g filter="url(#sketch)" stroke="${on ? INK : "#b9ad99"}" stroke-width="1.6" stroke-linejoin="round">
  <path d="M12 2h6l3 14h-8zM22 2h6l-3 14h-6z" fill="${on ? CORAL : "#ece4d6"}"/>
  <circle cx="20" cy="30" r="14" fill="${on ? SUN : "#f3ecdf"}"/>
  <path d="M20 21.5l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill="${on ? PAPER : "#e6dccb"}" stroke-width="1.2"/></g></svg>`;

// ---------- Charts ----------
// Bar colours live in style.css (ink blue series, coral highlight, pencil grey for "other").
// Values always sit in text beside each bar.
const hbar = (label, pct, value, tip, cls = "") =>
  `<div class="hrow ${cls}" tabindex="0" data-tip="${esc(tip)}"><span class="hl">${esc(label)}</span><span class="track"><i style="--w:${pct}%"></i></span><span class="hv">${value}</span></div>`;

// Lesson "What AI is": how a model weighs the next word (illustrative numbers)
export const NEXT = [
  { text: "The cat sat on the", words: [["mat", 41], ["sofa", 18], ["floor", 14], ["chair", 9], ["roof", 6]] },
  { text: "Sri Lanka is famous for its", words: [["tea", 46], ["beaches", 21], ["food", 11], ["history", 8], ["elephants", 5]] },
  { text: "To stay safe online, never share your", words: [["password", 52], ["personal", 15], ["location", 10], ["bank", 8], ["address", 6]] },
];

export const nextWord = {
  html: () => `
  <section class="widget">
    <h2>Try it: predict the next word</h2>
    <p class="muted small">A model sees a chance for every possible next word, then picks one. The numbers here are illustrative, not from a real model.</p>
    <div class="chips flat" role="group" aria-label="Choose a sentence">${NEXT.map((s, i) => `<button class="chip${i ? "" : " on"}" data-i="${i}" type="button">${esc(s.text)}...</button>`).join("")}</div>
    <p class="sentence" id="nw-s"></p>
    <div class="hbars" id="nw-bars"></div>
    <div class="row"><button class="btn primary small" id="nw-go" type="button">Let the AI pick a word</button><span class="muted small" id="nw-note" role="status"></span></div>
  </section>`,
  mount() {
    let cur = 0;
    const draw = (pick) => {
      const s = NEXT[cur], other = 100 - s.words.reduce((n, [, p]) => n + p, 0);
      $("#nw-s").innerHTML = `${esc(s.text)} <span class="blank">${pick ? esc(pick) : "___"}</span>`;
      $("#nw-bars").innerHTML =
        s.words.map(([w, p]) => hbar(w, p, p + "%" + (w === pick ? " · picked" : ""), `"${w}": ${p}% chance (illustrative)`, w === pick ? "picked" : "")).join("") +
        hbar("other words", other, other + "%", `All other words together: ${other}%`, "other");
    };
    document.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => {
      cur = +b.dataset.i;
      document.querySelectorAll("[data-i]").forEach((x) => x.classList.toggle("on", x === b));
      $("#nw-note").textContent = "";
      draw();
    }));
    $("#nw-go").onclick = () => {
      const s = NEXT[cur];
      let x = Math.random() * 100, pick = null;
      for (const [w, p] of s.words) if ((x -= p) < 0) { pick = w; break; }
      pick ||= "(a rarer word)";
      draw(pick);
      $("#nw-note").textContent = pick === s.words[0][0]
        ? "The most likely word won this time. Click again!"
        : "A less likely word won. That randomness is why the same question can get different answers.";
    };
    draw();
  },
};

// CRAFT lesson: what the prompt checker thinks of the weak vs strong prompt
export function craftScoreHtml(weak, strong) {
  const mark = (ok) => `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ok ? "M5 12.5l4.5 4.5L19 7.5" : "M6 6l12 12M18 6L6 18"}"/></svg>`;
  const parts = (r) => r.checks.map((c) => `<span class="part${c.ok ? " ok" : ""}">${mark(c.ok)} ${c.name}<span class="sr"> ${c.ok ? "(present)" : "(missing)"}</span></span>`).join("");
  const has = (r) => r.checks.filter((c) => c.ok).map((c) => c.name).join(", ") || "no CRAFT parts";
  return `
  <section class="widget">
    <h2>The checker's verdict</h2>
    <p class="muted small">Scores out of 100 from this site's prompt checker, for the weak and strong prompts compared below.</p>
    <div class="hbars">
      ${hbar("Weak prompt", weak.score, weak.score, `Weak prompt: ${weak.score}/100, has ${has(weak)}`)}
      ${hbar("Strong prompt", strong.score, strong.score, `Strong prompt: ${strong.score}/100, has ${has(strong)}`, "picked")}
    </div>
    <div class="parts-grid"><div><b class="small">Weak prompt</b><div class="parts">${parts(weak)}</div></div><div><b class="small">Strong prompt</b><div class="parts">${parts(strong)}</div></div></div>
  </section>`;
}

// Course map: best quiz score per lesson (single series, pass line at 2/3) with a table view
export function scoreChart(lessons, p, passed) {
  const rows = lessons.map((l, i) => {
    const r = p[l.id];
    return { n: i + 1, l, h: r ? (r.best / r.total) * 100 : 0, label: r ? `${r.best}/${r.total}${passed(p, l.id) ? ", passed" : ""}` : "not tried yet" };
  });
  const tried = lessons.some((l) => p[l.id]);
  return `
  <figure class="card vchart">
    <figcaption>Best quiz score per lesson</figcaption>
    <div class="vplot">
      ${[3, 2, 1, 0].map((v) => `<div class="gl${v === 2 ? " pass" : ""}" style="bottom:${(v / 3) * 100}%"><em>${v === 2 ? "pass mark" : v}</em></div>`).join("")}
      <div class="vbars">${rows.map((x) => `<div class="vcol" tabindex="0" data-tip="Lesson ${x.n}: ${esc(x.l.title)}, ${x.label}"><i style="--h:${x.h}%"></i><span>${x.n}</span></div>`).join("")}</div>
    </div>
    ${tried ? "" : `<p class="muted small center">Take your first quiz and your scores will appear here.</p>`}
    <details><summary>Show as table</summary>
      <table><thead><tr><th>#</th><th>Lesson</th><th>Best score</th></tr></thead>
      <tbody>${rows.map((x) => `<tr><td>${x.n}</td><td>${esc(x.l.title)}</td><td>${x.label}</td></tr>`).join("")}</tbody></table>
    </details>
  </figure>`;
}

// Safe or Not results: one cell per round, colour plus icon plus tooltip (never colour alone)
export function roundsChart(results) {
  return `
  <figure class="rounds">
    <figcaption class="small muted">Your rounds</figcaption>
    <div class="cells">${results.map((r, i) => `<span class="cell ${r.ok ? "ok" : "no"}" tabindex="0" data-tip="Round ${i + 1}: ${esc(r.text)} It's ${r.safe ? "safe" : "not safe"}. You were ${r.ok ? "right" : "wrong"}.">${icon(r.ok ? "check" : "x", 14)}<span class="sr">${r.ok ? "correct" : "wrong"}</span></span>`).join("")}</div>
  </figure>`;
}

// ---------- Animation + hover helpers ----------
export function tooltips() {
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);
  const show = (el) => {
    const r = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip;
    tip.style.left = Math.min(Math.max(r.left + r.width / 2, 130), innerWidth - 130) + "px";
    tip.style.top = r.top + "px";
    tip.classList.add("on");
  };
  const hide = () => tip.classList.remove("on");
  for (const ev of ["pointerover", "focusin"])
    document.addEventListener(ev, (e) => { const el = e.target.closest?.("[data-tip]"); if (el) show(el); });
  for (const ev of ["pointerout", "focusout"]) document.addEventListener(ev, (e) => e.target.closest?.("[data-tip]") && hide());
  addEventListener("scroll", hide, { passive: true });
}

export function confetti() {
  if (reduced()) return;
  const colors = ["#f6c445", "#e2603f", "#4f9a63", "#2f5f9e", "#ffb199"];
  const box = document.createElement("div");
  box.className = "confetti";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = Array.from({ length: 70 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * 0.4}s;--x:${((Math.random() * 2 - 1) * 140) | 0}px;--r:${(Math.random() * 900) | 0}deg"></i>`).join("");
  document.body.append(box);
  setTimeout(() => box.remove(), 3000);
}
