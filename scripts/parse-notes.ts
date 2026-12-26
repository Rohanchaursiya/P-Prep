import type { Question, Level } from '../src/types/question.ts'

const LEVEL_BY_ICON: Record<string, Level> = {
  '🟢': 'Basic',
  '🟡': 'Intermediate',
  '🔴': 'Advanced',
}

const FENCE = /^\s*(`{3,}|~{3,})/

export interface ParsedNotes {
  technology: string
  topics: string[]
  questions: Question[]
}

/** Splits an answer at its first top-level code block, without losing text. */
export function splitExample(body: string): Pick<Question, 'answer' | 'example'> {
  const start = body.search(/^```/m)
  if (start <= 0) return { answer: body, example: null }
  return { answer: body.slice(0, start).trimEnd(), example: body.slice(start) }
}

export function parseNotes(markdown: string, course: string, techId: string): ParsedNotes {
  const questions: Question[] = []
  const topics: string[] = []
  let technology = ''
  let topic = ''
  let openFence = ''
  let current: { number: string; question: string; level: Level; lines: string[] } | null = null

  const finishCard = () => {
    if (!current) return
    const { number, question, level, lines } = current
    current = null
    const body = lines.join('\n').trim().replace(/\n+---$/, '').trimEnd()
    if (!topic) throw new Error(`${techId} Q${number}: no topic heading above it`)
    if (!body) throw new Error(`${techId} Q${number}: empty answer`)
    if (!topics.includes(topic)) topics.push(topic)
    questions.push({
      id: `${techId}-${number}`,
      course,
      technology,
      topic,
      subtopic: null,
      level,
      question,
      ...splitExample(body),
    })
  }

  for (const line of markdown.split(/\r?\n/)) {
    const fence = line.match(FENCE)?.[1]
    if (fence) {
      if (!openFence) openFence = fence
      else if (fence.startsWith(openFence)) openFence = ''
    }

    const heading = !fence && !openFence ? line.match(/^(#{1,3}) (.+)$/) : null
    if (!heading) {
      current?.lines.push(line)
      continue
    }

    finishCard()
    const [, hashes, text] = heading
    if (hashes === '#') {
      technology = text.replace(/ Interview Questions and Answers$/, '').trim()
    } else if (hashes === '##') {
      topic = text.replace(/^\d+\.\s*/, '').trim()
    } else {
      const question = text.match(/^Q(\d+)\.\s*(.+)$/)
      if (!question) continue
      const [, number, rest] = question
      const icon = Object.keys(LEVEL_BY_ICON).find((key) => rest.trimEnd().endsWith(key))
      if (!icon) throw new Error(`${techId} Q${number}: missing level tag (🟢, 🟡 or 🔴)`)
      current = {
        number,
        question: rest.trimEnd().slice(0, -icon.length).trim(),
        level: LEVEL_BY_ICON[icon],
        lines: [],
      }
    }
  }
  finishCard()

  if (!technology) throw new Error(`${techId}: missing "# Title" heading`)
  const ids = new Set(questions.map((question) => question.id))
  if (ids.size !== questions.length) throw new Error(`${techId}: duplicate question numbers`)
  return { technology, topics, questions }
}
