# AI Skills Lab

A free, friendly course on using AI safely and writing better prompts, from Beginner to Pro. Built for kids, students, parents, teachers and professionals.

Developed by **[Althaf Rismy](https://terracoder-123.github.io/)**.

- Live (Firebase Hosting): https://ai-skills-lab-ar26.web.app
- Mirror (GitHub Pages): https://terracoder-123.github.io/ai-skills-lab/

## What's inside

- 24 lessons in 4 levels, each with an "In simple words" box, read-aloud, diagrams, a weak-vs-strong prompt comparison and a quiz (72 questions)
- Practice: Safe or Not? game (20 rounds), Prompt Library (29 prompts), Prompt Builder with a CRAFT checker and private-data warnings, a random Final Challenge, and a 28-word glossary
- An offline AI tutor ("Bit") that answers from the course content in the browser
- Progress dashboard with badges and charts, plus a printable certificate
- Blog posts and a Parents & Teachers page
- SEO: a crawlable page for every lesson, post, the glossary and the Parents page, with canonical URLs, Open Graph tags, schema.org data, `sitemap.xml` and `robots.txt`

No accounts, no tracking, no backend. Progress is saved in the visitor's browser.

## Workflow

```
node build.mjs      # regenerate SEO pages, sitemap and home-page schema after any content change
node test.mjs       # content, logic and SEO checks
firebase deploy --only hosting
git push            # GitHub Pages updates from docs/ on main
```

Run locally: `python -m http.server 5180 -d docs`, then open http://localhost:5180.

## Edit content

- Lessons, kid summaries, tutor answers and blog posts: `docs/content.js`
- Glossary, prompt library, game and the Parents & Teachers page: `docs/extras.js`
- Diagrams and charts: `docs/visuals.js`

## Design and motion

A dark neon theme with real-time animation. Everything degrades gracefully: without WebGL the page keeps a CSS glow and the plain picture, and with "reduce motion" switched on it shows still versions (no intro, no 3D, no moving text).

- `docs/style.css`: the theme, layouts and CSS animations
- `docs/fx.js`: site-wide motion (every page, including the SEO pages). Nebula sky, scroll reveals, split-text headings, decoding labels, counters, cursor follower, card spotlight and 3D tilt, magnetic buttons, page transitions (View Transitions API), the pinned story steps and the first-visit intro
- `docs/nebula.js`: the nebula shader shared by the sky and the 3D core
- `docs/core.js`: the home-page 3D "AI core" (Three.js). Its particles change shape per section: each home section names its shape with `data-core="..."`, and the "What you'll learn" story section locks the core onto a stage while it morphs
- `docs/guide.js`: the animated guide character in the hero, a WebGL puppet rig over one picture (`docs/assets/guide.webp`) that breathes, sways, waves, blinks, hops when clicked and follows the pointer with its eyes. The rig points (eyes, elbow, head) are pixel positions in that picture, so update them if you replace it
- `docs/vendor/three/`: Three.js 0.165.0 (MIT) and the bloom passes, served locally, with no CDN
- `docs/og-image.png`: the social share image
