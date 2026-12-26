import type { TopicGroup } from '../../services/filterQuestions'
import { questionKey, useKnown } from '../../services/progress'
import { QuestionItem } from './QuestionItem'
import styles from './TopicSection.module.css'

interface TopicSectionProps {
  group: TopicGroup
  openIds: ReadonlySet<string>
  onToggle: (id: string) => void
}

export function TopicSection({ group, openIds, onToggle }: TopicSectionProps) {
  const known = useKnown()

  return (
    <section id={group.id} className={styles.section} aria-labelledby={`${group.id}-title`}>
      <h2 id={`${group.id}-title`} className={styles.title}>
        {group.topic}
      </h2>
      <ul className={styles.list}>
        {group.questions.map((question) => (
          <QuestionItem
            key={question.id}
            question={question}
            open={openIds.has(question.id)}
            known={known.has(questionKey(question))}
            onToggle={onToggle}
          />
        ))}
      </ul>
    </section>
  )
}
