import type { RouteObject } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { CoursePage } from './pages/CoursePage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { TechnologyPage } from './pages/TechnologyPage.lazy'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/:courseId', element: <CoursePage /> },
      { path: '/:courseId/:techId', element: <TechnologyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
