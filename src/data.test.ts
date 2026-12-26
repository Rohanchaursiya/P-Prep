// @vitest-environment node
import { expect, test } from 'vitest'
import type { Question } from './types/question'

const files = import.meta.glob<Question[]>('./data/*/*.json', { import: 'default', eager: true })

test.each(Object.entries(files))('%s has a subtopic and example for every question', (_, questions) => {
  const incomplete = questions.filter((question) => !question.subtopic || !question.example)
  expect(incomplete.map((question) => question.id)).toEqual([])
})
