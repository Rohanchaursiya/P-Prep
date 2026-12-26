import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { expect, test } from 'vitest'
import { routes } from './routes'

const open = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

test('goes from home to Backend to an open MongoDB answer', async () => {
  const user = userEvent.setup()
  open('/')
  await user.click(screen.getByRole('link', { name: /^Browse Backend/ }))
  await user.click(screen.getByRole('link', { name: /^MongoDB/ }))

  const question = await screen.findByRole('button', { name: /What is MongoDB\?/, expanded: false })
  expect(screen.queryByText(/document-oriented NoSQL/)).not.toBeInTheDocument()
  await user.click(question)
  expect(question).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByText(/document-oriented NoSQL/)).toBeInTheDocument()
  await user.click(question)
  expect(screen.queryByText(/document-oriented NoSQL/)).not.toBeInTheDocument()
})

test('lists every question, and shows and hides all answers', async () => {
  const user = userEvent.setup()
  const { container } = open('/backend/redis')
  await user.click(await screen.findByRole('button', { name: 'Show all answers' }))
  expect(container.querySelectorAll('button[aria-expanded="true"]')).toHaveLength(63)
  await user.click(screen.getByRole('button', { name: 'Hide all answers' }))
  expect(container.querySelectorAll('button[aria-expanded="false"]')).toHaveLength(63)
})

test('filters questions and recovers from no matches', async () => {
  const user = userEvent.setup()
  open('/backend/redis')
  await user.type(await screen.findByRole('searchbox'), 'zzzz')
  await user.click(await screen.findByRole('button', { name: 'Clear filters' }))
  await user.click(screen.getByRole('button', { name: 'Advanced', pressed: false }))
  expect(await screen.findByText('16 of 63 questions')).toBeInTheDocument()
})

test('remembers known questions and where you stopped', async () => {
  const user = userEvent.setup()
  const page = open('/backend/redis')
  await user.click(await screen.findByRole('button', { name: 'Question 1 known' }))
  await user.click(screen.getByRole('button', { name: /What is Redis\?/ }))
  expect(screen.getByText('of 63 known', { exact: false })).toHaveTextContent('1 of 63 known')
  await user.click(screen.getByRole('button', { name: 'Hide known' }))
  expect(await screen.findByText('62 of 63 questions')).toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('p-prep:known')!)).toEqual(['Backend/redis-1'])
  page.unmount()

  open('/')
  expect(screen.getByText('1,500 questions, 1 known')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Continue with Redis, question 1' })).toHaveAttribute(
    'href',
    '/backend/redis#redis-1',
  )
})

test('search on the homepage opens the question', async () => {
  const user = userEvent.setup()
  open('/')
  await user.type(screen.getByRole('searchbox'), 'structure objectid')
  await user.click(await screen.findByRole('link', { name: /structure of an ObjectId/ }))
  expect(
    await screen.findByRole('button', { name: /structure of an ObjectId/, expanded: true }),
  ).toBeInTheDocument()
})

test('the homepage question reveals its answer, then moves on', async () => {
  const user = userEvent.setup()
  open('/')
  await user.click(await screen.findByRole('button', { name: 'Show answer' }))
  expect(screen.getByRole('link', { name: 'See the example' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Next question' })).toHaveFocus()
})

test('shows coming soon for Frontend', () => {
  open('/frontend')
  expect(screen.getByText('Coming soon')).toBeInTheDocument()
})

test.each(['/nope', '/backend/nope', '/a/b/c'])('shows not found for %s', (path) => {
  open(path)
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
})
