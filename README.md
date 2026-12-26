# P-Prep

Interview questions and answers for developers, built with React, TypeScript and Vite.

## Run it

Needs Node 24 or later.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site locally |
| `npm run build` | Type-checks and builds into `dist` |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code |
| `npm run data` | Regenerates the JSON from the notes |

## Data

`npm run data` combines two sources:

- **Notes** in `Resources/<Course>/**/*.md`: topics, questions and answers
- **Additions** in `content/<course>/<technology>.md`: a subtopic and an example for each question

It writes one JSON file per technology into `src/data/<course>/`, plus `catalog.json` (names and counts) and `search.json` (all questions without answers). It replaces the whole `src/data` folder, so edit the sources, not the JSON.

`Resources` is ignored by Git, so commit the generated JSON and `content`.

To add a technology, add a Markdown file in this format and run `npm run data`:

```md
# React Interview Questions and Answers

## 1. Hooks

### Q1. What is a hook? 🟢
The answer, in Markdown.
```

Levels are 🟢 Basic, 🟡 Intermediate and 🔴 Advanced. Sections without numbered questions are skipped.

Then add `content/<course>/<file name in lowercase>.md`:

```md
### Q1. What is a hook?
Subtopic: Core Concepts

The example, in Markdown.
```

The question must match the notes exactly. If an answer has text followed by a code block, that block and everything after it is already the example, so give only the subtopic. `npm run data` lists questions that still need either one, and `npm test` fails until they are complete.

Each question has these fields: `id`, `course`, `technology`, `topic`, `subtopic`, `level`, `question`, `answer`, `example`.

## Progress

Known questions and the last question read are saved in the browser (`localStorage`), so they stay on that device.

## Structure

```
scripts/          Markdown to JSON
content/          subtopics and examples
src/
├── components/   layout, common, home, courses, questions
├── pages/        one per route
├── hooks/        loading and filtering
├── services/     data access and filter logic
├── types/        the JSON schema
└── data/         generated JSON
```
