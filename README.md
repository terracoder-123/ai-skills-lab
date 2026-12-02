# AI Skills Lab

A free, friendly course on using AI safely and writing better prompts, from Beginner to Pro. Built for kids, students, parents, teachers and professionals.

Developed by **[Althaf Rismy](https://terracoder-123.github.io/)**.

- Live: https://ai-skills-lab.online (Firebase Hosting, also at https://ai-skills-lab-ar26.web.app)
- Mirror (GitHub Pages): https://terracoder-123.github.io/ai-skills-lab/

## What's inside

- 24 lessons in 4 levels, each with an "In simple words" box, read-aloud, diagrams, a weak-vs-strong prompt comparison and a quiz (72 questions)
- Practice: Safe or Not? game (20 rounds), Prompt Library (29 prompts), Prompt Builder with a CRAFT checker and private-data warnings, a random Final Challenge, and a 28-word glossary
- Talk to Kai: an offline AI tutor who answers from the course content in the browser and can read his answers aloud (his mouth moves as he talks)
- Kai also pops into the corner to celebrate passed quizzes, encourage you after a miss, react to Safe or Not answers and read lessons along with you
- XP, daily streaks and 10 XP levels, with a header chip, a dashboard card, flying "+XP" pops, streak toasts and a level-up celebration
- A daily challenge: one question a day, the same for everyone, drawn from 116 quiz, Safe or Not and prompt-pick questions, worth bonus XP
- Kai's wardrobe: every level unlocks a hoodie colour or an accessory (glasses, headphones, star pin, holo visor, crown), and Kai wears it everywhere on the site
- Move progress to another device with a QR code or link, with no account: the progress travels inside the link and is merged on the other device
- Installable as an app (Android, iPhone, desktop) that works offline
- A teacher pack: a printable worksheet with an answer key, and a slide deck to present, for every lesson
- Optional accounts (Google, or an email address and password): signed-in people can write blog posts, which appear once an admin approves them. Email accounts confirm their address first
- An admin panel: review, approve or send back posts, publish official posts, and control Kai (his lines, greeting, a home-page announcement, and his corner pop-ups). The super admin also makes and removes admins
- Progress dashboard with badges and charts, plus a printable certificate
- Blog posts, a Parents page, and a Teachers area (teacher pack, classes and the For schools page)
- SEO: a crawlable page for every lesson, post, the glossary and the Parents page, with canonical URLs, Open Graph tags, schema.org data, `sitemap.xml` and `robots.txt`

No tracking, and no account needed for the course: progress is saved in the visitor's browser. Signing in is optional and only used to write blog posts and for admins. Posts, profiles (name and picture), roles and Kai's settings are stored in Firebase (Authentication and Firestore), protected by `firestore.rules`.

## Workflow

```
node build.mjs      # regenerate SEO pages, sitemap, home-page schema and the offline file list in sw.js after any change
node test.mjs       # content, logic and SEO checks
firebase deploy --only hosting
git push            # GitHub Pages updates from docs/ on main
```

Automatic deploys: `.github/workflows/firebase-deploy.yml` publishes `docs/` and `firestore.rules` on every push to `main`, after `node test.mjs` passes. There's no key or secret: GitHub signs in to Google with Workload Identity Federation (pool `github`, provider `ai-skills-lab`, limited to this repository's `main` branch) as the `github-deploy` service account, which can only publish Hosting and Firestore rules.

Run locally: `python -m http.server 5180 -d docs`, then open http://localhost:5180.

Accounts:

```
firebase emulators:exec --only firestore --project demo-asl "node test-rules.mjs"   # check firestore.rules (needs Java)
firebase deploy --only firestore:rules                                                # publish the rules after changing them
```

To try accounts locally, run `firebase emulators:start --only auth,firestore --project demo-asl`, set `localStorage["asl-emulators"] = "1"` in the browser console on localhost, and reload. Roles live in `users/{uid}.role` (`user`, `admin` or `super`). Only a super admin can change a role (never their own); the first super admin is set by the project owner in the Firebase console (Firestore, `users`, their document, `role: super`).

## Edit content

- Lessons, kid summaries, tutor answers and blog posts: `docs/content.js`
- Glossary, prompt library, game and the Parents page: `docs/extras.js`
- Teacher pack (worksheets, slides and classroom activities): `docs/teach.js`
- Diagrams and charts: `docs/visuals.js`

## Design and motion

A dark neon theme with real-time animation. Everything degrades gracefully: without WebGL the page keeps a CSS glow and the plain picture, and with "reduce motion" switched on it shows still versions (no intro, no 3D, no moving text).

- `docs/style.css`: the theme, layouts and CSS animations
- `docs/fx.js`: site-wide motion (every page, including the SEO pages). Nebula sky, scroll reveals, split-text headings, decoding labels, counters, cursor follower, card spotlight and 3D tilt, magnetic buttons, page transitions (View Transitions API), the pinned story steps and the first-visit intro
- `docs/nebula.js`: the nebula shader shared by the sky and the 3D core
- `docs/core.js`: the home-page 3D "AI core" (Three.js). Its particles change shape per section: each home section names its shape with `data-core="..."`, and the "What you'll learn" story section locks the core onto a stage while it morphs
- `docs/guide.js`: Kai, the animated guide, a WebGL puppet rig over one picture (`docs/assets/guide.webp`). He breathes, sways, waves, blinks, nods, tilts his head, hops, follows the pointer with his eyes and talks with a mouth sprite (`docs/assets/guide-mouth.webp`). The same rig is used in the hero, as the tutor's avatar and as the corner buddy. The rig points (eyes, mouth, elbow, head) are pixel positions in that picture, so update them if you replace it
- `docs/buddy.js`: Kai in the corner, reacting to quizzes and the game and talking along with read-aloud
- `docs/xp.js`: XP, daily streaks and levels. The rules are at the top of the file, and `test.mjs` checks the logic. Progress is saved in the visitor's browser with the rest of their progress
- `docs/store.js`: where progress is kept (one object in localStorage)
- `docs/daily.js`: the daily challenge. Which question each day gets, and the one-answer-per-day record
- `docs/looks.js`: Kai's wardrobe. What unlocks at each level, and the accessories, drawn with Canvas 2D in the pixel space of `docs/assets/guide.webp`. Hoodie colours recolour the pixels marked in `docs/assets/guide-hoodie.webp`, keeping the shading
- `docs/sync.js`: moving progress between devices. It packs and compresses progress into the link (after the `#`, so it never reaches a server), and merges it on the other device. The QR code comes from `docs/vendor/uqr/` (uqr 0.1.2, MIT)
- `docs/pwa.js`, `docs/sw.js`, `docs/manifest.webmanifest`: install as an app and offline use. The service worker fetches fresh files first and falls back to saved copies offline. `build.mjs` writes its file list and version
- `docs/teach.js`: the teacher pack (worksheets, answer keys, slides and two discussion questions per lesson)
- `docs/account.js`, `docs/firebase-config.js`: optional sign-in (Google, or email and password, with password reset and email confirmation) and roles. The Firebase SDK is bundled in `docs/vendor/firebase/` (13.3.0, Apache-2.0) and only loads when someone signs in. Until `firebase-config.js` has the web app's `apiKey` and `appId`, accounts stay switched off
- `docs/community.js`, `docs/community-ui.js`: community blog posts, the review queue, the admin panel and Kai's settings. Public reads use Firestore's REST API, so readers never download the SDK
- `firestore.rules`, `test-rules.mjs`: who may read and write what, and the emulator tests for it
- `docs/vendor/three/`: Three.js 0.165.0 (MIT) and the bloom passes, served locally, with no CDN
- `docs/og-image.png`: the social share image
