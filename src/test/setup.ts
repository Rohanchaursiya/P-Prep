import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(cleanup)

// jsdom has no scrolling or layout.
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView = vi.fn()
vi.stubGlobal('scrollTo', vi.fn())
vi.stubGlobal(
  'IntersectionObserver',
  class {
    observe() {}
    disconnect() {}
  },
)
