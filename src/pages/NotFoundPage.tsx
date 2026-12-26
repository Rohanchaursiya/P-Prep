import { Link } from 'react-router-dom'
import { Container } from '../components/common/Container'
import { PageHeader } from '../components/common/PageHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <>
      <PageHeader title="Page not found" description="There is nothing at this address." />
      <Container>
        <Link to="/">Go to the homepage</Link>
      </Container>
    </>
  )
}
