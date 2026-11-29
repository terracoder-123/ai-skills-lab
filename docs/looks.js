// Kai's wardrobe: hoodie colours and accessories that unlock as you level up. The data and rules are
// pure (test.mjs checks them). paint() draws the chosen accessories with Canvas 2D in the pixel space of
// assets/guide.webp; guide.js uploads that as a texture so they bend with Kai's head. Hoodie colours
// recolour the pixels marked in assets/guide-hoodie.webp, keeping the shading.
import { levelFor } from "./xp.js";
import { progress } from "./store.js";

// tint: the colour for the darkest and the brightest fabric
export const COLORS = [
  { id: "navy", name: "Classic navy", level: 1, swatch: "#27307a" },
  { id: "mint", name: "Mint", level: 2, swatch: "#34d399", tint: [[6, 78, 59], [110, 231, 183]] },
  { id: "sunset", name: "Sunset", level: 4, swatch: "#fb923c", tint: [[124, 45, 18], [253, 186, 116]] },
  { id: "berry", name: "Berry", level: 7, swatch: "#e879f9", tint: [[112, 26, 117], [244, 114, 182]] },
  { id: "gold", name: "Gold", level: 9, swatch: "#facc15", tint: [[113, 63, 18], [253, 224, 71]] },
];
export const ITEMS = [
  { id: "glasses", slot: "face", name: "Smart glasses", level: 3 },
  { id: "headphones", slot: "head", name: "Headphones", level: 5 },
  { id: "pin", slot: "badge", name: "Star pin", level: 6 },
  { id: "visor", slot: "face", name: "Holo visor", level: 8 },
  { id: "crown", slot: "head", name: "Legend crown", level: 10 },
];
export const SLOTS = ["face", "head", "badge"];
export const DEFAULT_LOOK = { color: "navy", face: "", head: "", badge: "" };
const BY_ID = Object.fromEntries([...COLORS, ...ITEMS].map((x) => [x.id, x]));

// Only known items the level allows, each in its own slot
export function cleanLook(look, level) {
  const out = { ...DEFAULT_LOOK };
  const ok = (id) => BY_ID[id] && BY_ID[id].level <= level;
  if (COLORS.some((c) => c.id === look?.color) && ok(look.color)) out.color = look.color;
  for (const s of SLOTS) if (BY_ID[look?.[s]]?.slot === s && ok(look[s])) out[s] = look[s];
  return out;
}

export const levelOf = (p) => levelFor(p?._xp?.total || 0).level;
export const lookOf = (p) => cleanLook(p?._kai, levelOf(p));
export const currentLook = () => lookOf(progress.get());

// Put on a colour, or put on / take off an accessory (one per slot)
export function wear(look, id) {
  const x = BY_ID[id];
  if (!x) return look;
  if (!x.slot) return { ...look, color: id };
  return { ...look, [x.slot]: look[x.slot] === id ? "" : id };
}

export const isWorn = (look, id) => look.color === id || SLOTS.some((s) => look[s] === id);
export const unlocksBetween = (from, to) => [...COLORS, ...ITEMS].filter((x) => x.level > from && x.level <= to).sort((a, b) => a.level - b.level);
export const nextUnlock = (level) => [...COLORS, ...ITEMS].filter((x) => x.level > level).sort((a, b) => a.level - b.level)[0] || null;
export const tintOf = (look) => BY_ID[look.color]?.tint || null;
export const hasAccessories = (look) => SLOTS.some((s) => look[s]);

// Small line icons for the wardrobe tiles
export const ICONS = {
  glasses: '<circle cx="6.8" cy="13" r="3.6"/><circle cx="17.2" cy="13" r="3.6"/><path d="M10.4 12.6c1-.8 2.2-.8 3.2 0M3.2 12.4L1.8 10.6M20.8 12.4l1.4-1.8"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="2.5" y="13.5" width="5" height="7.5" rx="2.2"/><rect x="16.5" y="13.5" width="5" height="7.5" rx="2.2"/>',
  pin: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  visor: '<path d="M2.5 10.5c4-2.6 15-2.6 19 0v2.8c-4 3-15 3-19 0z"/><path d="M6.5 12.2h11"/>',
  crown: '<path d="M3.5 17.5h17l-1.4-9.5-4.3 3.6L12 5.5l-2.8 6.1-4.3-3.6z"/><path d="M5 20.5h14"/>',
};

// ---------- accessory painting (image pixels of assets/guide.webp, 467 x 1140) ----------
const grad = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
};
const rrect = (ctx, cx, cy, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, r);
};

function glasses(ctx) {
  const lenses = [[133, 205, 62, 46], [226, 199, 58, 44]];
  ctx.save();
  // tinted lenses with a soft glint
  for (const [x, y, w, h] of lenses) {
    rrect(ctx, x, y, w, h, 15);
    ctx.fillStyle = "rgba(186, 230, 253, 0.16)";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - 4);
    ctx.lineTo(x - w / 2 + 16, y - h / 2);
    ctx.lineTo(x - w / 2 + 27, y - h / 2);
    ctx.lineTo(x - w / 2, y + 9);
    ctx.fill();
    ctx.restore();
  }
  // frames, bridge and arms
  ctx.lineCap = "round";
  ctx.shadowColor = "rgba(34, 211, 238, 0.55)";
  ctx.shadowBlur = 6;
  ctx.strokeStyle = grad(ctx, 100, 180, 258, 220, [[0, "#8b5cf6"], [0.5, "#6366f1"], [1, "#22d3ee"]]);
  ctx.lineWidth = 6;
  for (const [x, y, w, h] of lenses) { rrect(ctx, x, y, w, h, 15); ctx.stroke(); }
  ctx.beginPath();
  ctx.moveTo(164, 202);
  ctx.quadraticCurveTo(181, 192, 197, 197);
  ctx.moveTo(102, 199);
  ctx.lineTo(88, 196);
  ctx.moveTo(255, 193);
  ctx.lineTo(267, 191);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  // thin highlight along the top of each frame
  ctx.strokeStyle = "rgba(237, 233, 254, 0.75)";
  ctx.lineWidth = 1.4;
  for (const [x, y, w, h] of lenses) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 12, y - h / 2 + 1.5);
    ctx.lineTo(x + w / 2 - 12, y - h / 2 + 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function visor(ctx) {
  ctx.save();
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(93, 190);
    ctx.quadraticCurveTo(182, 160, 272, 181);
    ctx.quadraticCurveTo(281, 200, 273, 220);
    ctx.quadraticCurveTo(182, 240, 95, 230);
    ctx.quadraticCurveTo(85, 210, 93, 190);
    ctx.closePath();
  };
  ctx.shadowColor = "rgba(34, 211, 238, 0.9)";
  ctx.shadowBlur = 14;
  shape();
  ctx.fillStyle = grad(ctx, 90, 0, 280, 0, [[0, "rgba(34, 211, 238, 0.5)"], [0.5, "rgba(139, 92, 246, 0.42)"], [1, "rgba(240, 171, 252, 0.5)"]]);
  ctx.fill();
  ctx.shadowBlur = 0;
  // scan lines and a shine across the top
  ctx.save();
  shape();
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
  for (let y = 164; y < 240; y += 4) ctx.fillRect(80, y, 210, 1.3);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(108, 192);
  ctx.quadraticCurveTo(182, 172, 258, 186);
  ctx.stroke();
  ctx.restore();
  shape();
  ctx.strokeStyle = "rgba(165, 243, 252, 0.95)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // side pods
  for (const [x, y] of [[88, 210], [277, 200]]) {
    rrect(ctx, x, y, 13, 30, 6);
    ctx.fillStyle = "#1e1b4b";
    ctx.fill();
    ctx.strokeStyle = "rgba(167, 139, 250, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#67e8f9";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y - 5, 2.4, 0, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function headphones(ctx) {
  ctx.save();
  ctx.lineCap = "round";
  // the band over the hair
  ctx.beginPath();
  ctx.ellipse(182, 230, 107, 180, 0, Math.PI * 1.04, Math.PI * 1.96);
  ctx.strokeStyle = grad(ctx, 0, 50, 0, 220, [[0, "#4c1d95"], [0.6, "#312e81"], [1, "#1e1b4b"]]);
  ctx.lineWidth = 15;
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.stroke();
  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.ellipse(182, 230, 107, 180, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.strokeStyle = "rgba(34, 211, 238, 0.85)";
  ctx.lineWidth = 2.2;
  ctx.shadowColor = "rgba(34, 211, 238, 0.9)";
  ctx.shadowBlur = 6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.ellipse(182, 230, 101, 174, 0, Math.PI * 1.15, Math.PI * 1.85);
  ctx.strokeStyle = "rgba(221, 214, 254, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // ear cups
  for (const [x, y, rx, ry, rot] of [[79, 233, 24, 36, -0.12], [286, 226, 19, 33, 0.12]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, 2, 0, 0, ry);
    g.addColorStop(0, "#7c3aed");
    g.addColorStop(0.55, "#3b2a8c");
    g.addColorStop(1, "#161236");
    ctx.fillStyle = g;
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowColor = "rgba(34, 211, 238, 0.95)";
    ctx.shadowBlur = 9;
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.35, -ry * 0.45, rx * 0.22, ry * 0.12, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function star(ctx, cx, cy, r1, r2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? r2 : r1;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

function pin(ctx) {
  ctx.save();
  const [x, y] = [121, 406];
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(30, 27, 75, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 230, 138, 0.9)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  star(ctx, x, y + 0.5, 13, 5.6);
  const g = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, 14);
  g.addColorStop(0, "#fffbeb");
  g.addColorStop(0.45, "#fbbf24");
  g.addColorStop(1, "#b45309");
  ctx.fillStyle = g;
  ctx.shadowColor = "rgba(251, 191, 36, 0.95)";
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

function crown(ctx) {
  ctx.save();
  ctx.translate(0, 12); // sits down into the hair
  // five points rising from a band that curves round the head
  ctx.beginPath();
  ctx.moveTo(126, 84);
  ctx.lineTo(118, 38);
  ctx.lineTo(145, 60);
  ctx.lineTo(160, 28);
  ctx.lineTo(178, 56);
  ctx.lineTo(196, 22);
  ctx.lineTo(210, 56);
  ctx.lineTo(228, 30);
  ctx.lineTo(236, 62);
  ctx.lineTo(252, 40);
  ctx.lineTo(240, 84);
  ctx.quadraticCurveTo(183, 100, 126, 84);
  ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, 22, 0, 96, [[0, "#fef3c7"], [0.35, "#fbbf24"], [0.8, "#d97706"], [1, "#92400e"]]);
  ctx.shadowColor = "rgba(251, 191, 36, 0.8)";
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#92400e";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.stroke();
  // the band
  ctx.beginPath();
  ctx.moveTo(128, 70);
  ctx.quadraticCurveTo(183, 86, 238, 70);
  ctx.lineTo(240, 84);
  ctx.quadraticCurveTo(183, 100, 126, 84);
  ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, 70, 0, 96, [[0, "#fde68a"], [1, "#b45309"]]);
  ctx.fill();
  ctx.stroke();
  // gems on the band and the tips
  const gem = (x, y, r, c) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  };
  gem(150, 82, 4.6, "#8b5cf6");
  gem(183, 87, 5.6, "#22d3ee");
  gem(216, 82, 4.6, "#f472b6");
  for (const [x, y] of [[118, 38], [160, 28], [196, 22], [228, 30], [252, 40]]) gem(x, y, 4, "#fde68a");
  ctx.restore();
}

const PAINT = { glasses, visor, headphones, pin, crown };

// Draws the look's accessories; ctx should already map image pixels to the canvas
export function paint(ctx, look) {
  for (const s of ["badge", "face", "head"]) if (look[s]) PAINT[look[s]]?.(ctx); // headphones go over the glasses arms
}
