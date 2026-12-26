import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './Markdown.module.css'

const blockComponents: Components = {
  table: ({ children }) => (
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Table">
      <table>{children}</table>
    </div>
  ),
  // Focusable, so wide code can be scrolled with the keyboard.
  pre: ({ children }) => (
    <pre tabIndex={0} role="region" aria-label="Code">
      {children}
    </pre>
  ),
}

// Questions sit inside a button, where a <p> is not valid HTML.
const inlineComponents: Components = {
  p: ({ children }) => <span>{children}</span>,
}

interface MarkdownProps {
  children: string
  inline?: boolean
}

export function Markdown({ children, inline = false }: MarkdownProps) {
  const content = (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={inline ? inlineComponents : blockComponents}
    >
      {children}
    </ReactMarkdown>
  )
  return inline ? (
    <span className={styles.markdown}>{content}</span>
  ) : (
    <div className={styles.markdown}>{content}</div>
  )
}
