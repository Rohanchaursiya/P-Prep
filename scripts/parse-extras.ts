import type { Question } from '../src/types/question.ts'

export interface Extra {
  question: string
  subtopic: string
  example: string
}

/**
 * Reads content/<course>/<technology>.md, which adds to the notes:
 *
 *   ### Q1. The question, exactly as in the notes
 *   Subtopic: Basics
 *
 *   The example, in Markdown. Left out when the notes already have one.
 */
export function parseExtras(markdown: string): Map<string, Extra> {
  const extras = new Map<string, Extra>()
  let inCode = false
  let current: { number: string; question: string; lines: string[] } | null = null

  const finish = () => {
    if (!current) return
    const { number, question, lines } = current
    const [first, ...rest] = lines.join('\n').trim().split('\n')
    const subtopic = first.match(/^Subtopic: (.+)$/)?.[1].trim()
    if (!subtopic) throw new Error(`Q${number}: the first line must be "Subtopic: ..."`)
    if (extras.has(number)) throw new Error(`Q${number}: appears twice`)
    extras.set(number, { question, subtopic, example: rest.join('\n').trim() })
  }

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) inCode = !inCode
    const heading = inCode ? null : line.match(/^### Q(\d+)\. (.+)$/)
    if (heading) {
      finish()
      current = { number: heading[1], question: heading[2].trim(), lines: [] }
    } else {
      current?.lines.push(line)
    }
  }
  if (inCode) throw new Error('a code block is not closed')
  finish()
  return extras
}

/** Adds subtopics and examples. An example in the notes always wins. */
export function applyExtras(questions: Question[], extras: Map<string, Extra>): Question[] {
  const unused = new Set(extras.keys())
  const merged = questions.map((question) => {
    const number = question.id.split('-').pop()!
    const extra = extras.get(number)
    if (!extra) return question
    unused.delete(number)
    if (extra.question !== question.question) {
      throw new Error(`Q${number}: notes say "${question.question}", content says "${extra.question}"`)
    }
    return {
      ...question,
      subtopic: extra.subtopic,
      example: question.example ?? (extra.example || null),
    }
  })
  if (unused.size > 0) throw new Error(`not in the notes: Q${[...unused].join(', Q')}`)
  return merged
}
