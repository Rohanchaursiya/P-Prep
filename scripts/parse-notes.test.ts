// @vitest-environment node
import { expect, test } from 'vitest'
import { parseNotes, splitExample } from './parse-notes.ts'

const FENCE = '```'
const notes = `# Demo Interview Questions and Answers

## Contents

1. [Basics](#1-basics)

## 1. Basics

### Q1. What is \`x\`? 🟢
Text.

| a | b |
|---|---|
| 1 | 2 |

### Q2. Show code. 🔴
Before:

${FENCE}bash
# not a heading
### Q9. Not a question 🟢
${FENCE}

After.

---

## 2. Quick Revision

### Common mistakes
- ignored
`

test('reads topic, level, question and answer', () => {
  const { technology, topics, questions } = parseNotes(notes, 'Backend', 'demo')
  expect(technology).toBe('Demo')
  expect(topics).toEqual(['Basics'])
  expect(questions).toHaveLength(2)
  expect(questions[0]).toEqual({
    id: 'demo-1',
    course: 'Backend',
    technology: 'Demo',
    topic: 'Basics',
    subtopic: null,
    level: 'Basic',
    question: 'What is `x`?',
    answer: 'Text.\n\n| a | b |\n|---|---|\n| 1 | 2 |',
    example: null,
  })
})

test('ignores headings inside code and drops the section divider', () => {
  const [, question] = parseNotes(notes, 'Backend', 'demo').questions
  expect(question.answer).toBe('Before:')
  expect(question.example).toContain('### Q9. Not a question 🟢')
  expect(question.example?.endsWith('After.')).toBe(true)
})

test('keeps an answer that starts with code whole', () => {
  const body = `${FENCE}js\n1\n${FENCE}`
  expect(splitExample(body)).toEqual({ answer: body, example: null })
})

test('rejects questions without a level or an answer', () => {
  expect(() => parseNotes('# D\n## 1. T\n### Q1. Hi?\nYes', 'Backend', 'd')).toThrow('missing level')
  expect(() => parseNotes('# D\n## 1. T\n### Q1. Hi? 🟢\n', 'Backend', 'd')).toThrow('empty answer')
})
