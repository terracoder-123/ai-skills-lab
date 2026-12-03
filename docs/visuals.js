// Pictures (original inline SVG art), charts and animation helpers. No DOM access at import time.
export { reveal } from "./fx.js";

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
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  print: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
};
// One line weight at every size: thin, even strokes of about 1.5 to 1.8 screen pixels
export const weight = (s) => +((s <= 14 ? 1.4 : s <= 20 ? 1.6 : s <= 28 ? 1.7 : 1.8) * 24 / s).toFixed(2);
export const icon = (k, s = 24, cls = "") =>
  `<svg class="${cls}" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${weight(s)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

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
  "safe-use|Rule 1: Treat every chat as if a stranger could read it": () => grid([["lock", "Passwords and codes"], ["card", "Bank and card numbers"], ["id", "TFN, Medicare, passport"], ["home", "Your home address"], ["chat", "Other people's messages"], ["folder", "Unapproved work files"]], "Never paste these into any AI chat", "no"),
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

// ---------- Illustrations ----------
const grad = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>`;
const art = (body, vb = "0 0 200 140") => `<svg class="art" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const star = (x, y, s, fill, cls = "") =>
  `<path class="${cls}" d="M${x} ${y - s}l${s * 0.3} ${s * 0.7} ${s * 0.7} ${s * 0.3}-${s * 0.7} ${s * 0.3}-${s * 0.3} ${s * 0.7}-${s * 0.3}-${s * 0.7}-${s * 0.7}-${s * 0.3} ${s * 0.7}-${s * 0.3}z" fill="${fill}"/>`;

const robot = (id) => `${grad(id)}
  <line x1="80" y1="20" x2="80" y2="34" stroke="#60a5fa" stroke-width="3" stroke-linecap="round"/>
  <circle class="pulse" cx="80" cy="16" r="5" fill="#06b6d4"/>
  <rect x="45" y="34" width="70" height="58" rx="18" fill="url(#${id})"/>
  <rect x="55" y="46" width="50" height="30" rx="10" fill="#070b1f"/>
  <g class="blink"><circle cx="69" cy="61" r="5" fill="#67e8f9"/><circle cx="91" cy="61" r="5" fill="#67e8f9"/></g>
  <path d="M71 84q9 6 18 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`;

export const ART = {
  // a friendly robot and a typing bubble
  beginner: art(`
    <g class="float">${robot("gB")}
      <rect x="57" y="96" width="46" height="28" rx="9" fill="#0f1f48" stroke="#3b62c4"/>
      <circle class="pulse" cx="80" cy="110" r="5" fill="#22d3ee"/>
    </g>
    <g class="float d2">
      <rect x="122" y="26" width="64" height="36" rx="12" fill="#0d1334" stroke="#41609e" stroke-width="2"/>
      <path d="M134 61l-7 11 16-11z" fill="#0d1334" stroke="#41609e" stroke-width="2" stroke-linejoin="round"/>
      <rect x="133" y="58" width="12" height="4" fill="#0d1334"/>
      <circle class="typing" cx="141" cy="44" r="4" fill="#60a5fa"/>
      <circle class="typing t2" cx="154" cy="44" r="4" fill="#60a5fa"/>
      <circle class="typing t3" cx="167" cy="44" r="4" fill="#60a5fa"/>
    </g>`),
  // a prompt card whose CRAFT bars grow in
  intermediate: art(`${grad("gI")}
    <rect x="38" y="14" width="124" height="112" rx="14" fill="#0b1132" stroke="#34558f" stroke-width="2"/>
    <text x="52" y="36" font-family="Orbitron, sans-serif" font-size="10" font-weight="700" letter-spacing="2" fill="#60a5fa">PROMPT</text>
    ${["C", "R", "A", "F", "T"].map((c, i) => `
      <text x="52" y="${55 + i * 15}" font-family="Orbitron, sans-serif" font-size="9" font-weight="700" fill="#22d3ee">${c}</text>
      <rect class="grow" style="animation-delay:${i * 0.18}s" x="66" y="${47 + i * 15}" width="${[80, 52, 70, 44, 60][i]}" height="8" rx="4" fill="url(#gI)"/>`).join("")}
    <g class="float d2">${star(172, 26, 9, "#06b6d4")}</g>
    <g class="float">${star(26, 110, 6, "#60a5fa")}</g>`),
  // steps that draw themselves, with ticks popping in
  advanced: art(`${grad("gA")}
    <path class="draw" d="M18 120H58V94H98V68H138V42H178" stroke="url(#gA)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[38, 104], [78, 78], [118, 52], [158, 26]].map(([x, y], i) => `
      <g class="pop" style="animation-delay:${0.5 + i * 0.3}s">
        <circle cx="${x}" cy="${y}" r="11" fill="#0b1132" stroke="#60a5fa" stroke-width="2"/>
        <path d="M${x - 5} ${y}l3.5 3.5 6-7" stroke="#34d399" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`).join("")}
    <g class="float">${star(186, 14, 8, "#06b6d4", "pulse")}</g>`),
  // shield + lock inside a slowly turning orbit
  pro: art(`${grad("gP")}
    <g class="spin">
      <circle cx="100" cy="70" r="60" fill="none" stroke="#60a5fa" stroke-opacity=".55" stroke-dasharray="3 7" stroke-width="1.5"/>
      <circle cx="160" cy="70" r="5" fill="#06b6d4"/><circle cx="40" cy="70" r="4" fill="#60a5fa"/><circle cx="100" cy="10" r="3.5" fill="#2563eb"/>
    </g>
    <g class="float">
      <path d="M100 24l34 12v26c0 24-15 38-34 45-19-7-34-21-34-45V36z" fill="url(#gP)"/>
      <path d="M93 64v-6a7 7 0 0 1 14 0v6" stroke="#070b1f" stroke-width="4" fill="none"/>
      <rect x="87" y="63" width="26" height="21" rx="5" fill="#070b1f"/>
      <circle class="pulse" cx="100" cy="73" r="3.5" fill="#67e8f9"/>
    </g>`),
  // practice hub: game controller + sparkles
  practice: art(`${grad("gG")}
    <g class="float"><rect x="40" y="46" width="120" height="62" rx="31" fill="url(#gG)"/>
      <rect x="62" y="70" width="22" height="7" rx="3" fill="#fff"/><rect x="69.5" y="62.5" width="7" height="22" rx="3" fill="#fff"/>
      <circle class="pulse" cx="128" cy="68" r="6" fill="#fde68a"/><circle cx="142" cy="82" r="6" fill="#fff"/></g>
    <g class="float d2">${star(30, 30, 9, "#06b6d4")}${star(176, 24, 7, "#60a5fa")}</g>`),
  // parents & teachers: open book with a heart
  family: art(`${grad("gF")}
    <g class="float"><path d="M100 40c-20-12-46-12-62-4v76c16-8 42-8 62 4z" fill="#0d1334" stroke="#41609e" stroke-width="2"/>
      <path d="M100 40c20-12 46-12 62-4v76c-16-8-42-8-62 4z" fill="#111a42" stroke="#41609e" stroke-width="2"/>
      ${[58, 70, 82].map((y) => `<rect x="52" y="${y}" width="34" height="4" rx="2" fill="#93c5fd"/><rect x="114" y="${y}" width="34" height="4" rx="2" fill="#a5f3fc"/>`).join("")}</g>
    <g class="float d2"><path class="pulse" d="M100 30c-6-10-22-6-18 6 3 7 18 14 18 14s15-7 18-14c4-12-12-16-18-6z" fill="url(#gF)"/></g>`),
};

// The logo: a lowercase "ai" drawn as one mark. The "a" is a speech bubble (a ring with a tail) and its
// stem is also the "i". One colour, the text colour: black in light mode, white in dark mode, and on the
// printable worksheets it's always black.
export const MARK = {
  bowl: "M6.61 22.47A8.4 8.4 0 1 1 10.95 27.21L5.3 28.8Z M18.7 19.6a4.2 4.2 0 1 0-8.4 0a4.2 4.2 0 1 0 8.4 0Z",
  stem: "M24.45 11.2a2.15 2.15 0 0 1 2.15 2.15v12.5a2.15 2.15 0 0 1-4.3 0v-12.5a2.15 2.15 0 0 1 2.15-2.15z",
  dot: [24.45, 5.6, 2.55],
};
export const MARK_PATHS = `<path fill-rule="evenodd" d="${MARK.bowl}"/><path d="${MARK.stem}"/><circle cx="${MARK.dot[0]}" cy="${MARK.dot[1]}" r="${MARK.dot[2]}"/>`;
export const LOGO = `<svg class="logo" viewBox="0 0 32 32" width="34" height="34" fill="currentColor" aria-hidden="true">${MARK_PATHS}</svg>`;
// The browser tab icon: the same mark in near-black, or near-white when the browser is in dark mode
export const LOGO_FLAT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>*{fill:#1d1d1f}@media (prefers-color-scheme:dark){*{fill:#f5f5f7}}</style>${MARK_PATHS}</svg>`;
// The app icon: a white mark on a black tile. rx 0 for the phone home screen, which rounds the corners itself
export const logoTile = (size = 512, rx = 0, scale = 0.72) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}"><defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2c2e"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect width="32" height="32" rx="${rx}" fill="url(#t)"/><g fill="#fff" transform="translate(16 16) scale(${scale}) translate(-16 -16.6)">${MARK_PATHS}</g></svg>`;

// The light/dark switch in the top bar (theme.js makes it work)
export const THEME_BTN = '<button class="theme-btn" type="button" role="switch" aria-checked="false" aria-label="Dark mode" title="Dark mode" data-theme-toggle><span class="tb-ic tb-sun"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg></span><span class="tb-ic tb-moon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg></span><span class="tb-knob" aria-hidden="true"><span class="tb-sun"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg></span><span class="tb-moon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg></span></span></button>';

// Kai's face in a little circle, for "In simple words" boxes and slides
export const KAI_FACE = '<span class="kai-face" aria-hidden="true"></span>';

// A unique neon cover image for each blog post, generated from its slug
const PAL = ["#2563eb", "#06b6d4", "#0ea5e9", "#10b981", "#3b82f6", "#f59e0b"];
export function cover(seed) {
  let n = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
  const id = "cv-" + seed;
  const blobs = Array.from({ length: 5 }, () =>
    `<circle cx="${(r() * 400) | 0}" cy="${(r() * 200) | 0}" r="${40 + ((r() * 70) | 0)}" fill="${PAL[(r() * PAL.length) | 0]}" opacity=".7"/>`).join("");
  return `<svg class="cover" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
    <pattern id="${id}-g" width="20" height="20" patternUnits="userSpaceOnUse"><path class="cv-grid" d="M20 0H0V20" fill="none" stroke="#93c5fd" stroke-opacity=".16"/></pattern></defs>
    <rect class="cv-bg" width="400" height="200" fill="#060a1e"/><g filter="url(#${id})">${blobs}</g><rect width="400" height="200" fill="url(#${id}-g)"/>
    ${star(200, 100, 26, "#fff", "pulse cv-star")}</svg>`;
}

// Badge medal
export const medal = (on) => `<svg viewBox="0 0 40 48" width="40" height="48" aria-hidden="true">
  <path d="M12 2h6l3 14h-8zM22 2h6l-3 14h-6z" fill="${on ? "#60a5fa" : "#233a62"}"/>
  <circle cx="20" cy="30" r="15" fill="${on ? "url(#gMd)" : "#121e44"}" stroke="${on ? "none" : "#263f72"}"/>
  ${on ? '<defs><linearGradient id="gMd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#fde047"/></linearGradient></defs>' : ""}
  <path d="M20 21l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="${on ? "#fff" : "#33497a"}"/></svg>`;

// ---------- Charts ----------
// Palette for the dark surface: series violet (#1d4ed8 to #60a5fa), highlight cyan (#0e7490 to #22d3ee),
// "other" muted lavender; bar colours live in style.css. Values always sit in text beside each bar.
const hbar = (label, pct, value, tip, cls = "") =>
  `<div class="hrow ${cls}" tabindex="0" data-tip="${esc(tip)}"><span class="hl">${esc(label)}</span><span class="track"><i style="--w:${pct}%"></i></span><span class="hv">${value}</span></div>`;

// Lesson "What AI is": how a model weighs the next word (illustrative numbers)
export const NEXT = [
  { text: "The cat sat on the", words: [["mat", 41], ["sofa", 18], ["floor", 14], ["chair", 9], ["roof", 6]] },
  { text: "Australia is famous for its", words: [["beaches", 38], ["kangaroos", 24], ["wildlife", 14], ["Outback", 9], ["coffee", 5]] },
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

// Course at a glance: minutes per level (real course data, single series)
export function courseChart(levels, lessons) {
  const rows = levels.map((v) => {
    const ls = lessons.filter((l) => l.level === v.id);
    return { v, n: ls.length, mins: ls.reduce((s, l) => s + l.mins, 0) };
  });
  const max = Math.max(...rows.map((r) => r.mins));
  return `
  <figure class="card vchart">
    <figcaption>Course at a glance: minutes per level</figcaption>
    <div class="hbars wide">${rows.map((r) => hbar(r.v.name, (r.mins / max) * 100, `${r.mins} min · ${r.n} lessons`, `${r.v.name}: ${r.n} lessons, about ${r.mins} minutes`)).join("")}</div>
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
  tip.setAttribute("aria-hidden", "true"); // a visual copy of text the page already has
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
  const colors = ["#60a5fa", "#22d3ee", "#34d399", "#fbbf24", "#38bdf8"];
  const box = document.createElement("div");
  box.className = "confetti";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = Array.from({ length: 70 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * 0.4}s;--x:${((Math.random() * 2 - 1) * 140) | 0}px;--r:${(Math.random() * 900) | 0}deg"></i>`).join("");
  document.body.append(box);
  setTimeout(() => box.remove(), 3000);
}

// "Tell your teacher": an email the learner sends from their own email app (we never see who it goes to)
export const teacherMail = () => "mailto:?" + new URLSearchParams({
  subject: "A free AI safety course for our class",
  body: "Hi,\n\nI've been learning on AI Skills Lab, a free course on using AI safely and writing better prompts. It has a classroom mode where you can see how the class is going, and a free worksheet and slides for every lesson.\n\nHave a look: https://ai-skills-lab.online/schools/\n\nThanks!",
}).toString().replace(/\+/g, "%20");
export const tellTeacher = () => `<a class="card teach-promo tell" href="${teacherMail()}"><span><b>Know a teacher who'd like this?</b><small>Send them a quick email about AI Skills Lab. It opens your own email app, and we don't see who you send it to.</small></span><span class="arr">→</span></a>`;

