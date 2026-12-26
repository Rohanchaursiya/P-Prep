import { lazy } from 'react'

/** Downloaded when first opened, which keeps the homepage light. */
export const TechnologyPage = lazy(() =>
  import('./TechnologyPage').then((module) => ({ default: module.TechnologyPage })),
)
