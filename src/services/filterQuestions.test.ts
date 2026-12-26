import { expect, test } from 'vitest'
import type { Question } from '../types/question'
import { filterQuestions, groupByTopic, NO_FILTERS } from './filterQuestions'

const base = { course: 'Backend', technology: 'T', subtopic: null, example: null }
const questions: Question[] = [
  { ...base, id: '1', topic: 'Indexing', level: 'Basic', question: 'What is an index?', answer: 'A lookup.' },
  { ...base, id: '2', topic: 'Indexing', level: 'Advanced', question: 'Why?', answer: 'Speed.', example: 'createIndex' },
  { ...base, id: '3', topic: 'Data & Auth', level: 'Basic', question: 'What is auth?', answer: 'Identity.' },
]
const ids = (change: Partial<typeof NO_FILTERS>) =>
  filterQuestions(questions, { ...NO_FILTERS, ...change }).map((question) => question.id)

test('filters by level and search together', () => {
  expect(ids({})).toEqual(['1', '2', '3'])
  expect(ids({ level: 'Basic' })).toEqual(['1', '3'])
  expect(ids({ search: '  INDEX ' })).toEqual(['1', '2'])
  expect(ids({ search: 'index', level: 'Basic' })).toEqual(['1'])
  expect(ids({ search: 'lookup what' })).toEqual(['1'])
  expect(ids({ search: 'nothing' })).toEqual([])
  expect(ids({ hidden: new Set(['Backend/1']) })).toEqual(['2', '3'])
})

test('groups in topic order and leaves out empty topics', () => {
  const groups = groupByTopic(['Data & Auth', 'Empty', 'Indexing'], questions)
  expect(groups.map((group) => [group.id, group.questions.length])).toEqual([
    ['data-auth', 1],
    ['indexing', 2],
  ])
})
