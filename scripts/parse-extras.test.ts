// @vitest-environment node
import { expect, test } from 'vitest'
import type { Question } from '../src/types/question.ts'
import { applyExtras, parseExtras } from './parse-extras.ts'

const question = (number: number, text: string, example: string | null = null): Question => ({
  id: `demo-${number}`,
  course: 'Backend',
  technology: 'Demo',
  topic: 'Basics',
  subtopic: null,
  level: 'Basic',
  question: text,
  answer: 'Yes.',
  example,
})

const extras = parseExtras(`### Q1. First?
Subtopic: One

Run it:

\`\`\`bash
### Q9. A comment, not a question
\`\`\`

### Q2. Second?
Subtopic: Two
`)

test('adds subtopics and examples, keeping an example from the notes', () => {
  const [first, second] = applyExtras([question(1, 'First?'), question(2, 'Second?', 'Own')], extras)
  expect(first.subtopic).toBe('One')
  expect(first.example).toBe('Run it:\n\n```bash\n### Q9. A comment, not a question\n```')
  expect(second).toMatchObject({ subtopic: 'Two', example: 'Own' })
})

test('rejects content that no longer matches the notes', () => {
  expect(() => applyExtras([question(1, 'Changed?'), question(2, 'Second?')], extras)).toThrow('Q1')
  expect(() => applyExtras([question(1, 'First?')], extras)).toThrow('not in the notes: Q2')
  expect(() => parseExtras('### Q1. A?\nNo subtopic line')).toThrow('Subtopic')
})
