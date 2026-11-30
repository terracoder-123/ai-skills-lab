// Kai as a corner buddy: he pops in to cheer when you pass, encourage you after a miss, react to
// game answers, and talk along when a lesson is read aloud. The rig (guide.js) loads on first use and
// draws him still with reduced motion; without WebGL the plain picture and speech bubble appear instead.
import { reduced } from "./fx.js";
import { icon } from "./visuals.js";

let el = null, kai = null, ready = null, hideT = 0, talking = false, on = true;

// Admins can switch Kai's corner pop-ups off in the admin panel
export const setEnabled = (v) => { on = v; if (!v) hide(); };

function ensure() {
  if (el?.isConnected) return;
  el = document.createElement("div");
  el.className = "buddy";
  el.setAttribute("aria-hidden", "true"); // results are announced by the page itself
  el.innerHTML = `
    <div class="kai" data-cursor="Hi!">
      <div class="kai-stage"><img class="guide-img" src="assets/guide.webp" alt="" width="467" height="1140" decoding="async"></div>
      <p class="guide-say quiet"><span></span></p>
    </div>
    <button class="buddy-x" type="button" tabindex="-1" aria-label="Hide Kai">${icon("x", 14)}</button>`;
  document.body.append(el);
  el.querySelector(".buddy-x").onclick = (e) => { e.stopPropagation(); hide(); };
  ready = import("./guide.js")
    .then((m) => (kai = m.mountGuide(el.querySelector(".kai"), { view: m.VIEWS.bust, tips: false, hello: false, still: reduced() })))
    .catch(() => null);
}

function show() {
  clearTimeout(hideT);
  requestAnimationFrame(() => el.classList.add("on"));
}

function stillSay(text) {
  const b = el.querySelector(".guide-say");
  b.querySelector("span").textContent = text;
  b.classList.remove("quiet");
}

// kind: celebrate | encourage | cheer | think | wave
export async function react(kind, text, secs = 4.5) {
  if (!on) return;
  ensure();
  show();
  await ready;
  kai ? kai.react(kind, text, secs) : stillSay(text);
  if (!talking) hideT = setTimeout(hide, secs * 1000 + 900);
}

// Read-aloud: Kai stays in the corner and moves his mouth while the speech plays
export async function talkAlong(start, text) {
  if (!on && start) return;
  ensure();
  talking = start;
  if (start) {
    show();
    await ready;
    if (text) kai ? kai.say(text, 3.5) : stillSay(text);
    kai?.talk(true);
  } else {
    kai?.talk(false);
    hideT = setTimeout(hide, 1400);
  }
}

export const word = () => kai?.word();

export function hide() {
  el?.classList.remove("on");
}
