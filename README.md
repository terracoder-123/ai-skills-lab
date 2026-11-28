# AI Skills Lab

A free, friendly course on using AI safely and writing better prompts, from Beginner to Pro. Built for kids, students, parents, teachers and professionals.

Developed by **[Althaf Rismy](https://terracoder-123.github.io/)**.

- Live (Firebase Hosting): https://ai-skills-lab-ar26.web.app
- Mirror (GitHub Pages): https://terracoder-123.github.io/ai-skills-lab/

## What's inside

- 16 lessons in 4 levels, each with an "In simple words" box, a read-aloud button, a weak-vs-strong prompt comparison and a quiz (48 questions)
- Practice: Safe or Not? game, Prompt Library (24 prompts), Prompt Builder with a CRAFT checker and private-data warnings, a random Final Challenge, and a 22-word glossary
- An offline AI tutor ("Bit") that answers from the course content in the browser
- Progress dashboard with badges and a score chart, plus a printable certificate
- Blog posts and a Parents & Teachers page

No accounts, no tracking, no backend. Progress is saved in the visitor's browser.

## Run locally

```
python -m http.server 5180 -d docs
```

Then open http://localhost:5180.

## Check

```
node test.mjs
```

## Deploy

```
firebase deploy --only hosting
```

GitHub Pages serves the `docs/` folder of the `main` branch automatically on every push.

## Edit content

- Lessons, kid summaries, tutor answers and blog posts: `docs/content.js`
- Glossary, prompt library, game and the Parents & Teachers page: `docs/extras.js`
