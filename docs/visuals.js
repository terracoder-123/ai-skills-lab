// Pictures (original inline SVG art), charts and animation helpers. No DOM access at import time.

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const $ = (s) => document.querySelector(s);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Illustrations ----------
const grad = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>`;
const art = (body, vb = "0 0 200 140") => `<svg class="art" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const star = (x, y, s, fill, cls = "") =>
  `<path class="${cls}" d="M${x} ${y - s}l${s * 0.3} ${s * 0.7} ${s * 0.7} ${s * 0.3}-${s * 0.7} ${s * 0.3}-${s * 0.3} ${s * 0.7}-${s * 0.3}-${s * 0.7}-${s * 0.7}-${s * 0.3} ${s * 0.7}-${s * 0.3}z" fill="${fill}"/>`;

const robot = (id) => `${grad(id)}
  <line x1="80" y1="20" x2="80" y2="34" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/>
  <circle class="pulse" cx="80" cy="16" r="5" fill="#06b6d4"/>
  <rect x="45" y="34" width="70" height="58" rx="18" fill="url(#${id})"/>
  <rect x="55" y="46" width="50" height="30" rx="10" fill="#1e1b4b"/>
  <g class="blink"><circle cx="69" cy="61" r="5" fill="#67e8f9"/><circle cx="91" cy="61" r="5" fill="#67e8f9"/></g>
  <path d="M71 84q9 6 18 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`;

export const ART = {
  // "Bit" the robot + typing bubble
  beginner: art(`
    <g class="float">${robot("gB")}
      <rect x="57" y="96" width="46" height="28" rx="9" fill="#ede9fe" stroke="#ddd6fe"/>
      <circle class="pulse" cx="80" cy="110" r="5" fill="#7c3aed"/>
    </g>
    <g class="float d2">
      <rect x="122" y="26" width="64" height="36" rx="12" fill="#fff" stroke="#ddd6fe" stroke-width="2"/>
      <path d="M134 61l-7 11 16-11z" fill="#fff" stroke="#ddd6fe" stroke-width="2" stroke-linejoin="round"/>
      <rect x="133" y="58" width="12" height="4" fill="#fff"/>
      <circle class="typing" cx="141" cy="44" r="4" fill="#7c3aed"/>
      <circle class="typing t2" cx="154" cy="44" r="4" fill="#7c3aed"/>
      <circle class="typing t3" cx="167" cy="44" r="4" fill="#7c3aed"/>
    </g>`),
  // a prompt card whose CRAFT bars grow in
  intermediate: art(`${grad("gI")}
    <rect x="38" y="14" width="124" height="112" rx="14" fill="#fff" stroke="#ddd6fe" stroke-width="2"/>
    <text x="52" y="36" font-family="Fredoka, sans-serif" font-size="11" font-weight="600" letter-spacing="2" fill="#7c3aed">PROMPT</text>
    ${["C", "R", "A", "F", "T"].map((c, i) => `
      <text x="52" y="${55 + i * 15}" font-family="Fredoka, sans-serif" font-size="10" font-weight="600" fill="#0891b2">${c}</text>
      <rect class="grow" style="animation-delay:${i * 0.18}s" x="66" y="${47 + i * 15}" width="${[80, 52, 70, 44, 60][i]}" height="8" rx="4" fill="url(#gI)"/>`).join("")}
    <g class="float d2">${star(172, 26, 9, "#06b6d4")}</g>
    <g class="float">${star(26, 110, 6, "#a78bfa")}</g>`),
  // steps that draw themselves, with ticks popping in
  advanced: art(`${grad("gA")}
    <path class="draw" d="M18 120H58V94H98V68H138V42H178" stroke="url(#gA)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[38, 104], [78, 78], [118, 52], [158, 26]].map(([x, y], i) => `
      <g class="pop" style="animation-delay:${0.5 + i * 0.3}s">
        <circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="#7c3aed" stroke-width="2"/>
        <path d="M${x - 5} ${y}l3.5 3.5 6-7" stroke="#059669" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`).join("")}
    <g class="float">${star(186, 14, 8, "#06b6d4", "pulse")}</g>`),
  // shield + lock inside a slowly turning orbit
  pro: art(`${grad("gP")}
    <g class="spin">
      <circle cx="100" cy="70" r="60" fill="none" stroke="#7c3aed" stroke-opacity=".4" stroke-dasharray="3 7" stroke-width="1.5"/>
      <circle cx="160" cy="70" r="5" fill="#06b6d4"/><circle cx="40" cy="70" r="4" fill="#a78bfa"/><circle cx="100" cy="10" r="3.5" fill="#7c3aed"/>
    </g>
    <g class="float">
      <path d="M100 24l34 12v26c0 24-15 38-34 45-19-7-34-21-34-45V36z" fill="url(#gP)"/>
      <path d="M93 64v-6a7 7 0 0 1 14 0v6" stroke="#1e1b4b" stroke-width="4" fill="none"/>
      <rect x="87" y="63" width="26" height="21" rx="5" fill="#1e1b4b"/>
      <circle class="pulse" cx="100" cy="73" r="3.5" fill="#67e8f9"/>
    </g>`),
  // practice hub: game controller + sparkles
  practice: art(`${grad("gG")}
    <g class="float"><rect x="40" y="46" width="120" height="62" rx="31" fill="url(#gG)"/>
      <rect x="62" y="70" width="22" height="7" rx="3" fill="#fff"/><rect x="69.5" y="62.5" width="7" height="22" rx="3" fill="#fff"/>
      <circle class="pulse" cx="128" cy="68" r="6" fill="#fde68a"/><circle cx="142" cy="82" r="6" fill="#fff"/></g>
    <g class="float d2">${star(30, 30, 9, "#06b6d4")}${star(176, 24, 7, "#a78bfa")}</g>`),
  // parents & teachers: open book with a heart
  family: art(`${grad("gF")}
    <g class="float"><path d="M100 40c-20-12-46-12-62-4v76c16-8 42-8 62 4z" fill="#fff" stroke="#ddd6fe" stroke-width="2"/>
      <path d="M100 40c20-12 46-12 62-4v76c-16-8-42-8-62 4z" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="2"/>
      ${[58, 70, 82].map((y) => `<rect x="52" y="${y}" width="34" height="4" rx="2" fill="#c4b5fd"/><rect x="114" y="${y}" width="34" height="4" rx="2" fill="#a5f3fc"/>`).join("")}</g>
    <g class="float d2"><path class="pulse" d="M100 30c-6-10-22-6-18 6 3 7 18 14 18 14s15-7 18-14c4-12-12-16-18-6z" fill="url(#gF)"/></g>`),
};

// Small robot head for "In simple words" boxes and the tutor header
export const MINI = art(robot("gM"), "40 8 80 90");

// Animated "neural network" behind the hero chat
const NODES = [[18, 30], [70, 12], [126, 38], [184, 18], [38, 92], [100, 82], [162, 102], [58, 146], [140, 150], [192, 70]];
const EDGES = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 2], [5, 6], [6, 3], [4, 7], [7, 8], [8, 6], [6, 9], [9, 3], [5, 8]];
export const NET = `<svg class="net" viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${EDGES.map(([a, b], i) => `<line class="edge" style="animation-delay:${-i * 0.4}s" x1="${NODES[a][0]}" y1="${NODES[a][1]}" x2="${NODES[b][0]}" y2="${NODES[b][1]}"/>`).join("")}
  ${NODES.map(([x, y], i) => `<circle class="node" style="animation-delay:${-i * 0.3}s" cx="${x}" cy="${y}" r="2.6"/>`).join("")}
</svg>`;

// A unique abstract cover image for each blog post, generated from its slug
const PAL = ["#7c3aed", "#06b6d4", "#ec4899", "#10b981", "#6366f1", "#f59e0b"];
export function cover(seed) {
  let n = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
  const id = "cv-" + seed;
  const blobs = Array.from({ length: 5 }, () =>
    `<circle cx="${(r() * 400) | 0}" cy="${(r() * 200) | 0}" r="${40 + ((r() * 70) | 0)}" fill="${PAL[(r() * PAL.length) | 0]}" opacity=".75"/>`).join("");
  return `<svg class="cover" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
    <pattern id="${id}-g" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#fff" fill-opacity=".35"/></pattern></defs>
    <rect width="400" height="200" fill="#eef0ff"/><g filter="url(#${id})">${blobs}</g><rect width="400" height="200" fill="url(#${id}-g)"/>
    ${star(200, 100, 26, "#fff", "pulse")}</svg>`;
}

// Badge medal
export const medal = (on) => `<svg viewBox="0 0 40 48" width="40" height="48" aria-hidden="true">
  <path d="M12 2h6l3 14h-8zM22 2h6l-3 14h-6z" fill="${on ? "#a78bfa" : "#d6d3e6"}"/>
  <circle cx="20" cy="30" r="15" fill="${on ? "url(#gMd)" : "#e7e5f2"}"/>
  ${on ? '<defs><linearGradient id="gMd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs>' : ""}
  <path d="M20 21l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="${on ? "#fff" : "#c9c6db"}"/></svg>`;

// ---------- Charts ----------
// Palette validated for the light surface (lightness, chroma, colour-blind separation, contrast):
// series #7c3aed, highlight #0891b2 (set in style.css as --a1 / --a2).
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

let io;
export function reveal(root) {
  if (!("IntersectionObserver" in window) || reduced()) return;
  io ||= new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    io.unobserve(e.target);
    setTimeout(() => { e.target.classList.remove("reveal", "in"); e.target.style.transitionDelay = ""; }, 900);
  }), { rootMargin: "0px 0px -40px 0px" });
  root.querySelectorAll(".card, .lesson > section, .callout, .widget, .kids, .sim-col, .quiz fieldset, .rules li, .post > p, .post > ul, .post .prompt-box, .doc > section").forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    io.observe(el);
  });
}

export function confetti() {
  if (reduced()) return;
  const colors = ["#7c3aed", "#06b6d4", "#10b981", "#f59e0b", "#ec4899"];
  const box = document.createElement("div");
  box.className = "confetti";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = Array.from({ length: 70 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * 0.4}s;--x:${((Math.random() * 2 - 1) * 140) | 0}px;--r:${(Math.random() * 900) | 0}deg"></i>`).join("");
  document.body.append(box);
  setTimeout(() => box.remove(), 3000);
}
