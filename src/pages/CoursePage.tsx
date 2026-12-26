import { Link, useParams } from 'react-router-dom'
import { Container } from '../components/common/Container'
import { Notice } from '../components/common/Notice'
import { PageHeader } from '../components/common/PageHeader'
import { TechnologyList } from '../components/courses/TechnologyList'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { findCourse } from '../services/questions'
import { NotFoundPage } from './NotFoundPage'

export function CoursePage() {
  const course = findCourse(useParams().courseId)
  useDocumentTitle(course?.name)
  if (!course) return <NotFoundPage />

  const isEmpty = course.technologies.length === 0
  return (
    <>
      <PageHeader
        title={course.name}
        description={
          isEmpty ? 'This course has no questions yet.' : 'Choose a technology to read its questions.'
        }
        back={{ to: '/', label: 'Home' }}
      />
      <Container>
        {isEmpty ? (
          <Notice title="Coming soon">
            <Link to="/backend">Read the Backend questions instead</Link>
          </Notice>
        ) : (
          <TechnologyList course={course} />
        )}
      </Container>
    </>
  )
}
