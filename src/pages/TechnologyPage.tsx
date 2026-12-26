import { useParams } from 'react-router-dom'
import { Button } from '../components/common/Button'
import { Container } from '../components/common/Container'
import { Notice } from '../components/common/Notice'
import { PageHeader } from '../components/common/PageHeader'
import { NextTechnology } from '../components/questions/NextTechnology'
import { QuestionBrowser } from '../components/questions/QuestionBrowser'
import { TechnologyProgress } from '../components/questions/TechnologyProgress'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useQuestions } from '../hooks/useQuestions'
import { findCourse, findTechnology } from '../services/questions'
import type { Course, Technology } from '../types/question'
import { NotFoundPage } from './NotFoundPage'

export function TechnologyPage() {
  const { courseId, techId } = useParams()
  const course = findCourse(courseId)
  const tech = findTechnology(course, techId)
  useDocumentTitle(tech?.name)
  if (!course || !tech) return <NotFoundPage />

  return (
    <>
      <PageHeader
        title={tech.name}
        back={{ to: `/${course.id}`, label: course.name }}
      >
        <TechnologyProgress course={course} tech={tech} />
      </PageHeader>
      <TechnologyQuestions key={`${course.id}/${tech.id}`} course={course} tech={tech} />
      <NextTechnology course={course} tech={tech} />
    </>
  )
}

function TechnologyQuestions({ course, tech }: { course: Course; tech: Technology }) {
  const state = useQuestions(course.id, tech.id)

  if (state.status === 'ready') {
    return <QuestionBrowser questions={state.questions} topics={tech.topics} />
  }
  return (
    <Container>
      {state.status === 'loading' ? (
        <p role="status">Loading questions…</p>
      ) : (
        <Notice title="The questions could not be loaded">
          <p>Check your connection, then try again.</p>
          <Button onClick={() => window.location.reload()}>Reload page</Button>
        </Notice>
      )}
    </Container>
  )
}
