/** Combines Resources/<Course>/**\/*.md with content/<course>/*.md into src/data. Run with: npm run data */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join, sep } from 'node:path'
import type { Catalog, Course, Question, SearchEntry } from '../src/types/question.ts'
import { applyExtras, parseExtras } from './parse-extras.ts'
import { parseNotes } from './parse-notes.ts'

const ROOT = join(import.meta.dirname, '..')
const SOURCE = join(ROOT, 'Resources')
const CONTENT = join(ROOT, 'content')
const OUTPUT = join(ROOT, 'src', 'data')
const COURSES = ['Backend', 'Frontend']

/** Adds the subtopics and examples kept in content/, if there are any. */
function addExtras(questions: Question[], course: string, id: string): Question[] {
  const path = join(CONTENT, course, `${id}.md`)
  if (!existsSync(path)) return questions
  try {
    return applyExtras(questions, parseExtras(readFileSync(path, 'utf8')))
  } catch (error) {
    throw new Error(`content/${course}/${id}.md: ${(error as Error).message}`, { cause: error })
  }
}

const toJson = (value: unknown) => JSON.stringify(value, null, 2) + '\n'

if (!existsSync(SOURCE)) {
  throw new Error(`Notes not found at ${SOURCE}. The existing JSON was left unchanged.`)
}

// Parse everything first, so a bad note never leaves half-written data.
const files = new Map<string, Question[]>()
const catalog: Catalog = { courses: [] }

for (const name of COURSES) {
  const course: Course = { id: name.toLowerCase(), name, technologies: [] }
  const folder = join(SOURCE, name)
  const notes = existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md'))
    : []

  for (const note of notes) {
    const id = basename(note, '.md').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const path = join(course.id, `${id}.json`)
    if (files.has(path)) throw new Error(`Two notes in ${name} are both named "${id}"`)
    const { technology, topics, questions } = parseNotes(readFileSync(join(folder, note), 'utf8'), name, id)
    if (questions.length === 0) throw new Error(`${note}: no questions found`)
    files.set(path, addExtras(questions, course.id, id))
    course.technologies.push({ id, name: technology, topics, questionCount: questions.length })
  }

  course.technologies.sort((a, b) => a.name.localeCompare(b.name))
  catalog.courses.push(course)
}

rmSync(OUTPUT, { recursive: true, force: true })
for (const course of catalog.courses) mkdirSync(join(OUTPUT, course.id), { recursive: true })
for (const [path, questions] of files) {
  writeFileSync(join(OUTPUT, path), toJson(questions))
  console.log(`${String(questions.length).padStart(5)}  ${path}`)
}
writeFileSync(join(OUTPUT, 'catalog.json'), toJson(catalog))

// Questions without answers, so searching everything stays a small download.
const searchIndex: SearchEntry[] = [...files].flatMap(([path, questions]) => {
  const [course, file] = path.split(sep)
  return questions.map((q) => ({
    to: `/${course}/${file.replace('.json', '')}#${q.id}`,
    technology: q.technology,
    subtopic: q.subtopic ?? q.topic,
    question: q.question,
  }))
})
writeFileSync(join(OUTPUT, 'search.json'), JSON.stringify(searchIndex) + '\n')

const total = [...files.values()].reduce((sum, questions) => sum + questions.length, 0)
console.log(`${String(total).padStart(5)}  questions in ${files.size} files`)

const incomplete = [...files.values()].flat().filter((q) => !q.subtopic || !q.example)
if (incomplete.length > 0) {
  console.warn(`${String(incomplete.length).padStart(5)}  still need a subtopic or example in content/:`)
  console.warn(`       ${incomplete.slice(0, 10).map((q) => q.id).join(', ')}${incomplete.length > 10 ? ', ...' : ''}`)
}
