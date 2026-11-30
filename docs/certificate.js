// Certificates. Anyone who passes every lesson can download theirs as a picture. Signed in, they can also
// get a share link: the certificate is recorded in Firestore (certificates/{uid}, public to read), and the
// rules only accept it when the learner's saved progress shows every lesson passed.
import * as A from "./account.js";
import { saveNow } from "./cloud.js";
import { progress, passedCount } from "./store.js";
import { lessons } from "./content.js";
import { BUBBLE, SPARK } from "./visuals.js";

export async function issueCertificate(name) {
  const { sdk, db } = await A.firebase(), uid = A.current().user.uid;
  await saveNow(); // the rules check the saved progress, so make sure it's up to date
  await sdk.setDoc(sdk.doc(db, "certificates", uid), { name, passed: passedCount(progress.get(), lessons), issuedAt: sdk.serverTimestamp() });
  return uid;
}

export async function getCertificate(id) {
  const { sdk, db } = await A.firebase();
  const snap = await sdk.getDoc(sdk.doc(db, "certificates", id));
  return snap.exists() ? snap.data() : null;
}

// The certificate as a picture to save or share (1600 x 1130, the shape of an A4 page on its side)
export async function certificatePng({ name, date, author, link }) {
  const W = 1600, H = 1130, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  await Promise.all(["700 92px 'Space Grotesk'", "600 30px 'Space Grotesk'", "500 26px Manrope", "700 22px Manrope"].map((f) => document.fonts?.load(f).catch(() => {})));
  // paper, a blue frame and a soft glow
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
  const frame = g.createLinearGradient(0, 0, W, H);
  frame.addColorStop(0, "#1d4ed8"); frame.addColorStop(0.55, "#2563eb"); frame.addColorStop(1, "#06b6d4");
  g.lineWidth = 18; g.strokeStyle = frame; g.strokeRect(9, 9, W - 18, H - 18);
  g.lineWidth = 2; g.strokeStyle = "#cbd5e1"; g.strokeRect(46, 46, W - 92, H - 92);
  const glow = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, 900);
  glow.addColorStop(0, "rgba(37, 99, 235, 0.10)"); glow.addColorStop(1, "rgba(37, 99, 235, 0)");
  g.fillStyle = glow; g.fillRect(48, 48, W - 96, H - 96);
  // the logo
  g.save(); g.translate(W / 2 - 48, 96); g.scale(3, 3);
  const lg = g.createLinearGradient(0, 0, 32, 32); lg.addColorStop(0, "#2563eb"); lg.addColorStop(1, "#06b6d4");
  g.fillStyle = lg; g.fill(new Path2D(BUBBLE)); g.fillStyle = "#ffffff"; g.fill(new Path2D(SPARK));
  g.beginPath(); g.arc(23.6, 7.6, 1.5, 0, Math.PI * 2); g.fill(); g.restore();
  // the words
  g.textAlign = "center"; g.fillStyle = "#0e7490";
  g.font = "700 22px Manrope"; g.letterSpacing = "6px";
  g.fillText("CERTIFICATE OF COMPLETION", W / 2, 300);
  g.letterSpacing = "0px"; g.fillStyle = "#0b1020";
  let size = 92;
  do { g.font = `700 ${size}px 'Space Grotesk', sans-serif`; size -= 4; } while (g.measureText(name).width > W - 320 && size > 40);
  g.fillText(name, W / 2, 430);
  g.fillStyle = "#3b4256"; g.font = "500 30px Manrope, sans-serif";
  g.fillText("has completed", W / 2, 500);
  g.fillStyle = "#1d4ed8"; g.font = "700 54px 'Space Grotesk', sans-serif";
  g.fillText("AI Skills Lab: Beginner to Pro", W / 2, 585);
  g.fillStyle = "#5f6880"; g.font = "500 26px Manrope, sans-serif";
  g.fillText(`Safe AI use · What to ask · Prompt engineering · ${lessons.length} lessons and quizzes`, W / 2, 645);
  g.strokeStyle = "#e2e8f0"; g.lineWidth = 2; g.beginPath(); g.moveTo(220, 790); g.lineTo(W - 220, 790); g.stroke();
  g.fillStyle = "#3b4256"; g.font = "600 28px 'Space Grotesk', sans-serif";
  g.textAlign = "left"; g.fillText(date, 220, 845);
  g.textAlign = "right"; g.fillText(`Developed by ${author}`, W - 220, 845);
  g.textAlign = "center"; g.fillStyle = "#5f6880"; g.font = "500 22px Manrope, sans-serif";
  g.fillText(link ? `Check it's real: ${link.replace(/^https?:\/\//, "")}` : "ai-skills-lab.online", W / 2, 960);
  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}
