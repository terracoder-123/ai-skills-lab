// Usernames and profile pictures. People choose a username (never their real name) and a picture when
// they sign up; Google sign-ins choose them the first time. Usernames are unique: each one is claimed in
// usernames/{lowercase name} (firestore.rules checks the claim belongs to the person).

// A picture is the first letter of the username on a colour, like a contact card (new accounts start with
// the grey one), or one of the site's own drawings: white shapes on a soft colour circle, with details in
// the circle's darker colour (class "d", or "dl" for a line). The database keeps the picture's id, like
// "initial-blue" or "fox", in the profile's "emoji" field (named from when people chose an emoji).
export const INITIALS = [
  // [id, name for screen readers, top colour, bottom colour]
  ["initial-grey", "Grey initial", "#a7adbb", "#7f8697"],
  ["initial-blue", "Blue initial", "#6aaefc", "#2f74e6"],
  ["initial-purple", "Purple initial", "#b49aff", "#7450e2"],
  ["initial-pink", "Pink initial", "#ff94bf", "#da4b88"],
  ["initial-orange", "Orange initial", "#ffaa4f", "#ec7414"],
  ["initial-green", "Green initial", "#66cf80", "#25984c"],
];
export const DEFAULT_PICTURE = INITIALS[0][0];
export const AVATARS = [
  // [id, name for screen readers, top colour, bottom colour, drawing on a 24 x 24 grid]
  ["fox", "Fox", "#ffa45c", "#ef6a2e",
    '<path d="M3.6 4.2 9 8.3h6l5.4-4.1-.9 8.1c-.6 4.4-4 7.9-7.5 8.3-3.5-.4-6.9-3.9-7.5-8.3z"/><circle class="d" cx="8.8" cy="12.3" r="1.15"/><circle class="d" cx="15.2" cy="12.3" r="1.15"/><ellipse class="d" cx="12" cy="17.1" rx="1.45" ry="1.1"/>'],
  ["koala", "Koala", "#a9b3c1", "#738093",
    '<circle cx="5.4" cy="8.8" r="3.7"/><circle cx="18.6" cy="8.8" r="3.7"/><ellipse cx="12" cy="13.6" rx="6.9" ry="6.5"/><circle class="d" cx="5.4" cy="8.8" r="1.6"/><circle class="d" cx="18.6" cy="8.8" r="1.6"/><circle class="d" cx="9.1" cy="12.3" r="1"/><circle class="d" cx="14.9" cy="12.3" r="1"/><rect class="d" x="10.2" y="13.2" width="3.6" height="4.8" rx="1.8"/>'],
  ["panda", "Panda", "#5d6675", "#2f3542",
    '<circle cx="6.2" cy="6.6" r="2.9"/><circle cx="17.8" cy="6.6" r="2.9"/><circle cx="12" cy="13" r="7.6"/><ellipse class="d" cx="8.9" cy="12.4" rx="1.9" ry="2.5" transform="rotate(28 8.9 12.4)"/><ellipse class="d" cx="15.1" cy="12.4" rx="1.9" ry="2.5" transform="rotate(-28 15.1 12.4)"/><circle cx="9.2" cy="12" r=".7"/><circle cx="14.8" cy="12" r=".7"/><ellipse class="d" cx="12" cy="16.2" rx="1.3" ry=".95"/>'],
  ["owl", "Owl", "#cfa77c", "#8f6a45",
    '<path d="M5 4.6 8.7 7.4c2.2-.9 4.4-.9 6.6 0L19 4.6l-.3 8.2c0 4.5-3 8-6.7 8s-6.7-3.5-6.7-8z"/><circle class="d" cx="9" cy="12" r="2.7"/><circle class="d" cx="15" cy="12" r="2.7"/><circle cx="9" cy="12" r="1.15"/><circle cx="15" cy="12" r="1.15"/><path class="d" d="M10.8 14.8h2.4L12 17.2z"/>'],
  ["penguin", "Penguin", "#62a2ea", "#2c6cd0",
    '<path d="M12 3.4c4.3 0 6.4 3.9 6.4 8.4 0 5-2.5 8.6-6.4 8.6s-6.4-3.6-6.4-8.6c0-4.5 2.1-8.4 6.4-8.4z"/><path d="M5.4 11.4C3.7 12.9 3.2 15 3.4 16.8c1.2-.9 2-2.1 2.3-3.2zM18.6 11.4c1.7 1.5 2.2 3.6 2 5.4-1.2-.9-2-2.1-2.3-3.2z"/><ellipse cx="9.6" cy="20.7" rx="1.9" ry=".9"/><ellipse cx="14.4" cy="20.7" rx="1.9" ry=".9"/><path class="d" d="M12 4.4c3.5 0 5.4 3.3 5.4 7.3v.9H6.6v-.9c0-4 1.9-7.3 5.4-7.3z"/><path d="M7.9 9.9a2.3 2.3 0 0 1 4.1-1.5 2.3 2.3 0 0 1 4.1 1.5c0 1.3-.5 2.2-1.3 2.9H9.2c-.8-.7-1.3-1.6-1.3-2.9z"/><circle class="d" cx="10.2" cy="10" r=".85"/><circle class="d" cx="13.8" cy="10" r=".85"/><path class="d" d="M10.9 11.5h2.2L12 13.1z"/>'],
  ["cat", "Cat", "#ff92b4", "#e5558a",
    '<path d="M4.6 3.9 9.1 7.5c1.9-.6 3.9-.6 5.8 0l4.5-3.6-.2 8.8c0 4.3-3.2 7.4-7.2 7.4s-7.2-3.1-7.2-7.4z"/><ellipse class="d" cx="9.1" cy="12.6" rx="1.05" ry="1.5"/><ellipse class="d" cx="14.9" cy="12.6" rx="1.05" ry="1.5"/><path class="d" d="M10.9 15.2h2.2L12 16.5z"/>'],
  ["dog", "Dog", "#e3b37e", "#b57c46",
    '<path d="M12 6c3.6 0 5.6 2.6 5.6 6.4 0 4.2-2.4 7.4-5.6 7.4s-5.6-3.2-5.6-7.4C6.4 8.6 8.4 6 12 6z"/><path d="M5.5 6.4C3.3 6.7 2.4 9.7 2.8 12.9c.2 1.6 1.6 2.3 2.5 1.3-.2-2.7 0-5.2.9-6.9zM18.5 6.4c2.2.3 3.1 3.3 2.7 6.5-.2 1.6-1.6 2.3-2.5 1.3.2-2.7 0-5.2-.9-6.9z"/><circle class="d" cx="9.7" cy="11.5" r="1"/><circle class="d" cx="14.3" cy="11.5" r="1"/><ellipse class="d" cx="12" cy="14.9" rx="1.7" ry="1.2"/>'],
  ["rabbit", "Rabbit", "#d7a8ff", "#a26cf0",
    '<ellipse cx="9.1" cy="6.4" rx="2" ry="4.6"/><ellipse cx="14.9" cy="6.4" rx="2" ry="4.6"/><circle cx="12" cy="15.3" r="5.9"/><ellipse class="d" cx="9.1" cy="6.6" rx=".8" ry="2.9"/><ellipse class="d" cx="14.9" cy="6.6" rx=".8" ry="2.9"/><circle class="d" cx="9.9" cy="14.6" r=".95"/><circle class="d" cx="14.1" cy="14.6" r=".95"/><ellipse class="d" cx="12" cy="16.9" rx=".95" ry=".75"/>'],
  ["frog", "Frog", "#7fd48d", "#3aa856",
    '<circle cx="7.6" cy="8.4" r="3.3"/><circle cx="16.4" cy="8.4" r="3.3"/><ellipse cx="12" cy="14.4" rx="8.4" ry="5.7"/><circle class="d" cx="7.6" cy="8.4" r="1.45"/><circle class="d" cx="16.4" cy="8.4" r="1.45"/><path class="d" d="M7.3 15c2.9 2.6 6.5 2.6 9.4 0-.1 1.1-2 3.1-4.7 3.1S7.4 16.1 7.3 15z"/>'],
  ["lion", "Lion", "#ffc35c", "#f08e1a",
    '<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="4.4" r="2.6"/><circle cx="16.47" cy="5.85" r="2.6"/><circle cx="19.23" cy="9.65" r="2.6"/><circle cx="19.23" cy="14.35" r="2.6"/><circle cx="16.47" cy="18.15" r="2.6"/><circle cx="12" cy="19.6" r="2.6"/><circle cx="7.53" cy="18.15" r="2.6"/><circle cx="4.77" cy="14.35" r="2.6"/><circle cx="4.77" cy="9.65" r="2.6"/><circle cx="7.53" cy="5.85" r="2.6"/><circle class="d" cx="12" cy="12.2" r="6.1"/><circle cx="12" cy="12.2" r="5.3"/><circle class="d" cx="10.1" cy="11.4" r=".85"/><circle class="d" cx="13.9" cy="11.4" r=".85"/><path class="d" d="M10.8 13.4h2.4L12 14.9z"/><path class="dl" d="M12 14.9v.8M10.6 16.2c.6.4 1.1.4 1.4-.5.3.9.8.9 1.4.5"/>'],
  ["turtle", "Turtle", "#55d0c6", "#1b9a90",
    '<path d="M3.4 14.4C3.4 9.3 7 6.4 11.4 6.4s8 2.9 8 8z"/><rect x="2.4" y="14.9" width="18" height="2.1" rx="1.05"/><circle cx="20.4" cy="12.6" r="2.4"/><rect x="5.8" y="16.4" width="2.9" height="3.6" rx="1.3"/><rect x="14.2" y="16.4" width="2.9" height="3.6" rx="1.3"/><path class="d" d="M11.4 8.6l2.4 1.4v2.6l-2.4 1.4-2.4-1.4V10z"/><path class="dl" d="M9 12.6l-2.6 1.8M13.8 12.6l2.6 1.8M11.4 8.6V7"/><circle class="d" cx="21" cy="12.1" r=".65"/>'],
  ["whale", "Whale", "#5cc9f8", "#1d8ed6",
    '<path d="M2.8 12.6C2.8 8.7 6.4 6.6 10.8 6.6c5 0 7.6 3 8.1 5.5l2.6-2.6c.6 1.9.3 3.9-1 5.1 1.1 1 1.4 2.4 1.1 3.4l-2.9-2c-1.6 2.4-4.6 3.5-7.9 3.5-4.5 0-8-2.7-8-6.9z"/><circle cx="9" cy="3.7" r=".75"/><circle cx="11" cy="2.9" r=".75"/><circle cx="13" cy="3.7" r=".75"/><circle class="d" cx="7.8" cy="11.4" r=".95"/><path class="d" d="M4.3 14.7c3.6 2.8 9 3 13.1.9-4.2 3.2-9.8 2.5-13.1-.9z"/>'],
  ["robot", "Robot", "#a0aabd", "#5c6982",
    '<rect x="11.3" y="4.2" width="1.4" height="4" rx=".7"/><circle cx="12" cy="3.7" r="1.6"/><rect x="3.6" y="7.8" width="16.8" height="12" rx="3.6"/><rect x="1.7" y="11.6" width="1.6" height="4.2" rx=".8"/><rect x="20.7" y="11.6" width="1.6" height="4.2" rx=".8"/><circle class="d" cx="9" cy="13" r="1.6"/><circle class="d" cx="15" cy="13" r="1.6"/><rect class="d" x="9.4" y="16.3" width="5.2" height="1.4" rx=".7"/>'],
  ["rocket", "Rocket", "#ff7676", "#df3d54",
    '<path d="M12 2.6c3 2.3 4.4 5.7 4.4 9.8v4H7.6v-4c0-4.1 1.4-7.5 4.4-9.8z"/><path d="M7.4 12.6 4.6 15.7v3.4l2.8-1.8zM16.6 12.6l2.8 3.1v3.4l-2.8-1.8z"/><path d="M10 17.6h4c0 1.8-1 3.2-2 4-1-.8-2-2.2-2-4z"/><circle class="d" cx="12" cy="9.8" r="1.9"/>'],
  ["star", "Star", "#ffd65c", "#f5a300",
    '<path d="M12 4.3l2.2 5.2 5.6.5-4.3 3.7 1.3 5.5L12 16.3l-4.8 2.9 1.3-5.5L4.2 10l5.6-.5z" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>'],
  ["bolt", "Lightning", "#9a8aff", "#5a4ae0",
    '<path d="M13.6 2.8 5.8 13.4h5.3l-1.2 7.8 8.3-11h-5.3z" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>'],
  ["planet", "Planet", "#b9a2ff", "#7148e6",
    '<circle cx="12" cy="12" r="5.4"/><ellipse class="ds" cx="12" cy="12" rx="9.6" ry="3.3" transform="rotate(-18 12 12)" pathLength="100" stroke-dasharray="26.8 73.2" stroke-dashoffset="-11.6"/><ellipse cx="12" cy="12" rx="9.6" ry="3.3" transform="rotate(-18 12 12)" fill="none" stroke="#fff" stroke-width="1.7"/>'],
  ["sprout", "Sprout", "#8fe39b", "#3cb655",
    '<rect x="11.2" y="10.6" width="1.6" height="8" rx=".8"/><path d="M11.6 12.2C7.6 12.4 4.8 10.2 4.4 6.4c4-.4 6.8 1.8 7.2 5.8zM12.4 10.6c.2-4.2 3-6.8 7.2-7 .2 4.2-2.6 6.8-7.2 7z"/><path d="M6 20.6c1-2.5 3.4-3.6 6-3.6s5 1.1 6 3.6z"/><path class="dl" d="M6 7.6l4.8 3.8M18 5.2l-4.6 4.4"/>'],
  ["headphones", "Headphones", "#66e3bf", "#14b386",
    '<path d="M4.6 14v-1.8a7.4 7.4 0 0 1 14.8 0V14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><rect x="3" y="12.8" width="4.6" height="7.6" rx="2.2"/><rect x="16.4" y="12.8" width="4.6" height="7.6" rx="2.2"/><rect class="d" x="4.6" y="14.6" width="1.4" height="4" rx=".7"/><rect class="d" x="18" y="14.6" width="1.4" height="4" rx=".7"/>'],
  ["palette", "Paint palette", "#ffadad", "#f2545b",
    '<path d="M12 3.4c-5 0-8.6 3.8-8.6 8.6 0 4.6 3.6 8.6 8.2 8.6 1.6 0 2.2-.9 2-1.9-.2-1.2-1-1.8-.8-3 .2-1.2 1.2-1.8 2.6-1.8h1.8c2 0 3.4-1.4 3.4-3.4 0-4-3.8-7.1-8.6-7.1z"/><circle class="d" cx="7.9" cy="11.2" r="1.45"/><circle class="d" cx="9.6" cy="7.5" r="1.45"/><circle class="d" cx="13.9" cy="6.8" r="1.45"/><circle class="d" cx="17.1" cy="9.2" r="1.45"/>'],
  ["football", "Football", "#7cc3fb", "#3392ec",
    '<circle cx="12" cy="12" r="8.6"/><path class="d" d="M12.00 8.90 L14.95 11.04 L13.82 14.51 L10.18 14.51 L9.05 11.04Z"/><path class="d" d="M14.19 6.31 L16.74 8.16 L19.53 7.83 A8.6 8.6 0 0 0 13.64 3.55Z M18.09 12.32 L17.12 15.32 L18.30 17.87 A8.6 8.6 0 0 0 20.55 10.95Z M13.58 17.89 L10.42 17.89 L8.36 19.80 A8.6 8.6 0 0 0 15.64 19.80Z M6.88 15.32 L5.91 12.32 L3.45 10.95 A8.6 8.6 0 0 0 5.70 17.87Z M7.26 8.16 L9.81 6.31 L10.36 3.55 A8.6 8.6 0 0 0 4.47 7.83Z"/><path class="dl" d="M12.00 8.90 L12.00 5.70 L14.19 6.31 M12.00 5.70 L9.81 6.31 M14.95 11.04 L17.99 10.05 L18.09 12.32 M17.99 10.05 L16.74 8.16 M13.82 14.51 L15.70 17.10 L13.58 17.89 M15.70 17.10 L17.12 15.32 M10.18 14.51 L8.30 17.10 L6.88 15.32 M8.30 17.10 L10.42 17.89 M9.05 11.04 L6.01 10.05 L7.26 8.16 M6.01 10.05 L5.91 12.32"/>'],
  ["plane", "Paper plane", "#96abff", "#4a6cf2",
    '<path d="M3.2 11.4 20.4 4.2l-4.8 15.9-4.3-5.8z" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><path class="dl" d="M11.3 14.3 20.4 4.2"/><path class="d" d="M11.3 14.3l1 4.6 1.8-2.2z"/>'],
  ["gamepad", "Game controller", "#ea9ff8", "#bb48d8",
    '<path d="M7.2 7.8h9.6c3 0 4.5 2.2 4.9 5.4l.5 3.6c.3 2.2-1 3.6-2.6 3.6-1.2 0-2-.7-2.6-1.8l-1.1-2.2H8.1L7 18.6c-.6 1.1-1.4 1.8-2.6 1.8-1.6 0-2.9-1.4-2.6-3.6l.5-3.6c.4-3.2 1.9-5.4 4.9-5.4z"/><rect class="d" x="5.4" y="11.4" width="3.4" height="1.3" rx=".65"/><rect class="d" x="6.45" y="10.35" width="1.3" height="3.4" rx=".65"/><circle class="d" cx="16" cy="11.3" r=".95"/><circle class="d" cx="17.9" cy="13.1" r=".95"/>'],
  ["cactus", "Cactus", "#b0e35a", "#6fb414",
    '<path d="M10 19.2V6.4a2 2 0 0 1 4 0v12.8z"/><path d="M10 14.4H7.8a1.8 1.8 0 0 1-1.8-1.8V9.8a1.4 1.4 0 0 1 2.8 0v1.8H10zM14 12.2h2.2a1.6 1.6 0 0 0 1.6-1.6V8.6a1.4 1.4 0 0 0-2.8 0v1H14z"/><path d="M7 19.6h10l-1.1 2.6H8.1z"/>'],
];
const BY_ID = new Map([...INITIALS, ...AVATARS].map((a) => [a[0], a]));
// People who chose an emoji before keep the closest drawing. The emoji are written as code points, so
// the site's files stay free of emoji characters.
const OLD = {
  "\u{1F98A}": "fox", "\u{1F428}": "koala", "\u{1F998}": "koala", "\u{1F43C}": "panda", "\u{1F989}": "owl", "\u{1F427}": "penguin",
  "\u{1F42C}": "whale", "\u{1F422}": "turtle", "\u{1F419}": "whale", "\u{1F431}": "cat", "\u{1F436}": "dog", "\u{1F430}": "rabbit",
  "\u{1F981}": "lion", "\u{1F42F}": "lion", "\u{1F438}": "frog", "\u{1F984}": "star", "\u{1F432}": "frog", "\u{1F916}": "robot",
  "\u{1F47D}": "planet", "\u{1F680}": "rocket", "\u{2B50}": "star", "\u{26A1}": "bolt", "\u{1F308}": "palette", "\u{1F33B}": "sprout",
  "\u{1F335}": "cactus", "\u{1F3A8}": "palette", "\u{1F3A7}": "headphones", "\u{26BD}": "football",
};
export const isAvatar = (id) => BY_ID.has(id);
export const avatarId = (v) => (BY_ID.has(v) ? v : OLD[v] || "");
// The letter on an initial picture: the username's first letter or number ("" if it has neither)
export const initialOf = (name) => (String(name || "").match(/[A-Za-z0-9]/) || [""])[0].toUpperCase();
// A plain head-and-shoulders shape, for an initial picture with no letter yet (the username isn't typed)
const PERSON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.4" r="4.3"/><path d="M3.8 21c.5-4.6 3.9-7.6 8.2-7.6s7.7 3 8.2 7.6z"/></svg>';
// The picture as markup, or "" if there isn't one. It's decorative: the person's name is always beside it.
// `name` is the username, for the letter on an initial picture.
export const avatarArt = (v, cls = "", name = "") => {
  const a = BY_ID.get(avatarId(v));
  if (!a) return "";
  const art = a[4] ? `<svg viewBox="0 0 24 24">${a[4]}</svg>` : initialOf(name) || PERSON;
  return `<span class="ava${a[4] ? "" : " ini"}${cls ? " " + cls : ""}" style="--a:${a[2]};--b:${a[3]}" aria-hidden="true">${art}</span>`;
};
const pictureName = (a) => (a[4] ? a[1] : "Your initial");

export const usernameKey = (s) => String(s || "").trim().toLowerCase();
// names that could be mistaken for the site or its staff
const RESERVED = /^(admin|administrator|moderator|mod|support|staff|official|kai|aiskillslab|ai_skills_lab|teacher|system|root|null|undefined)$/;
const RUDE = /(fuck|shit|bitch|cunt|slut|whore|nigg|porn|nazi)/; // short on purpose: words like "Sussex" must still work

// What's wrong with a username, or "" if it's fine
export function checkUsername(s) {
  const name = String(s || "").trim(), key = name.toLowerCase();
  if (name.length < 3 || name.length > 20) return "Usernames are 3 to 20 characters long.";
  if (!/^[A-Za-z0-9_]+$/.test(name)) return "Use only letters, numbers and underscores (_), with no spaces.";
  if (/\d{6,}/.test(name)) return "Please leave out long numbers, like phone or student numbers.";
  if (RESERVED.test(key)) return "That username is reserved. Please choose another.";
  if (RUDE.test(key)) return "Please choose a friendlier username.";
  return "";
}

// The picture choice: one row showing the picture (your initial to begin with) that opens to the other
// colours and the drawings. They're radio buttons, each named for screen readers. `who` is the username.
export function avatarPicker(esc, chosen = "", who = "") {
  const pick = avatarId(chosen) || DEFAULT_PICTURE;
  const opt = ([id, label]) => `<label title="${esc(label)}"><input type="radio" name="emoji" value="${id}"${id === pick ? " checked" : ""}>${avatarArt(id, "", who)}<span class="sr">${esc(label)}</span></label>`;
  return `<fieldset class="pic-pick"><legend>Profile picture</legend><details>
    <summary><span class="pic-now">${avatarArt(pick, "", who)}</span><span class="pic-name">${esc(pictureName(BY_ID.get(pick)))}</span><span class="pic-go"><span>Change</span><span>Done</span></span></summary>
    <div class="pic-panel"><p class="pic-h">Your initial</p><div class="pic-grid">${INITIALS.map(opt).join("")}</div>
    <p class="pic-h">Or a drawing</p><div class="pic-grid">${AVATARS.map(opt).join("")}</div></div>
  </details></fieldset>`;
}

// Keeps every picture choice up to date (wired once, for the whole page): the letter follows the username
// as it's typed, the row shows the chosen picture, and choosing one by tap or click closes the choices
export function wirePictures(doc = document) {
  doc.addEventListener("input", (e) => {
    const f = e.target.form;
    if (e.target.name !== "username" || !f?.querySelector(".pic-pick")) return;
    const l = initialOf(e.target.value);
    f.querySelectorAll(".pic-pick .ava.ini").forEach((s) => (l ? (s.textContent = l) : (s.innerHTML = PERSON)));
  });
  doc.addEventListener("change", (e) => {
    const box = e.target.closest?.(".pic-pick"), a = BY_ID.get(e.target.value);
    if (!box || e.target.name !== "emoji" || !a) return;
    box.querySelector(".pic-now").innerHTML = e.target.parentElement.querySelector(".ava").outerHTML;
    box.querySelector(".pic-name").textContent = pictureName(a);
  });
  doc.addEventListener("click", (e) => {
    const d = e.detail > 0 && e.target.closest?.(".pic-grid label")?.closest("details"); // not keyboard choices
    if (d) setTimeout(() => { d.open = false; d.querySelector("summary").focus({ preventScroll: true }); }, 160);
  });
}

// A verified teacher's photo: cropped to a square, made small (at most 60,000 characters as a JPEG data
// URL, which is what the database rules allow) and re-drawn, which also drops hidden data like location
export async function photoFromFile(file, size = 192) {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file?.type || "")) throw new Error("Choose a JPEG, PNG or WebP picture.");
  if (file.size > 15e6) throw new Error("That picture is too big. Choose one under 15 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    for (const q of [0.86, 0.76, 0.66, 0.52]) {
      const d = c.toDataURL("image/jpeg", q);
      if (d.length <= 60000) return d;
    }
    throw new Error("That picture couldn't be made small enough. Try another one.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
export const isPhoto = (s) => /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s || "") && s.length <= 60000;

// Passwords: long enough, not a well-known one, and not your username or email
const COMMON = /^(password\d*|passw0rd|12345678\d*|123456789|qwerty\d*|qwertyuiop|iloveyou\d*|11111111|abc12345|letmein\d*|welcome\d*|football\d*|monkey\d*|dragon\d*|sunshine\d*|princess\d*|aaaaaaaa)$/i;
export function passwordProblem(pw, { email = "", username = "" } = {}) {
  if (pw.length < 8) return "Use at least 8 characters for your password.";
  if (pw.length > 128) return "That password is too long. Use 128 characters or fewer.";
  if (COMMON.test(pw) || /^(.)\1+$/.test(pw)) return "That password is too easy to guess. Try three random words together.";
  const low = pw.toLowerCase(), local = email.split("@")[0].toLowerCase();
  if ((username.length >= 3 && low.includes(username.toLowerCase())) || (local.length >= 3 && low.includes(local))) return "Don't use your username or email in your password.";
  return "";
}

// Only send people back to pages on this site after signing in (a hash route like #/learn)
export const safeBack = (h) => (/^#\/[A-Za-z0-9/_-]*$/.test(h || "") && !/^#\/(welcome|signin)\b/.test(h) ? h : "#/");

export const usernameField = (esc, value = "") => `<label class="field"><span>Username</span><input class="input" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" value="${esc(value)}" required><small>3 to 20 letters, numbers or underscores. Shown on your posts and to your teacher, so please don't use your real name.</small></label>`;
