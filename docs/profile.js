// Usernames and emoji profile pictures. People choose a username (never their real name) and an emoji
// when they sign up; Google sign-ins choose them the first time. Usernames are unique: each one is
// claimed in usernames/{lowercase name} (firestore.rules checks the claim belongs to the person).
// The emoji are written as code points, so the site's files stay free of emoji characters.

export const AVATARS = [
  ["\u{1F98A}", "Fox"], ["\u{1F428}", "Koala"], ["\u{1F998}", "Kangaroo"], ["\u{1F43C}", "Panda"],
  ["\u{1F989}", "Owl"], ["\u{1F427}", "Penguin"], ["\u{1F42C}", "Dolphin"], ["\u{1F422}", "Turtle"],
  ["\u{1F419}", "Octopus"], ["\u{1F431}", "Cat"], ["\u{1F436}", "Dog"], ["\u{1F430}", "Rabbit"],
  ["\u{1F981}", "Lion"], ["\u{1F42F}", "Tiger"], ["\u{1F438}", "Frog"], ["\u{1F984}", "Unicorn"],
  ["\u{1F432}", "Dragon"], ["\u{1F916}", "Robot"], ["\u{1F47D}", "Alien"], ["\u{1F680}", "Rocket"],
  ["\u{2B50}", "Star"], ["\u{26A1}", "Lightning"], ["\u{1F308}", "Rainbow"], ["\u{1F33B}", "Sunflower"],
  ["\u{1F335}", "Cactus"], ["\u{1F3A8}", "Paint palette"], ["\u{1F3A7}", "Headphones"], ["\u{26BD}", "Football"],
];
export const isAvatar = (e) => AVATARS.some(([a]) => a === e);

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

// The emoji picker: a group of radio buttons, each labelled with the emoji's name for screen readers
export function avatarPicker(esc, chosen = "", name = "emoji") {
  const pick = isAvatar(chosen) ? chosen : AVATARS[0][0];
  return `<fieldset class="emoji-pick"><legend>Choose your profile picture</legend><div class="emoji-grid">${AVATARS.map(([e, label]) =>
    `<label title="${esc(label)}"><input type="radio" name="${name}" value="${esc(e)}"${e === pick ? " checked" : ""}><span aria-hidden="true">${e}</span><span class="sr">${esc(label)}</span></label>`).join("")}</div></fieldset>`;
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
