import type { SearchEntry } from '../types/question'

export async function loadSearchIndex(): Promise<SearchEntry[]> {
  return (await import('../data/search.json')).default
}

/** Every word must match. Matches in the question itself come first. */
export function searchEntries(entries: SearchEntry[], text: string): SearchEntry[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const inQuestion: SearchEntry[] = []
  const elsewhere: SearchEntry[] = []
  for (const entry of entries) {
    const question = entry.question.toLowerCase()
    const all = `${question} ${entry.technology} ${entry.subtopic}`.toLowerCase()
    if (words.every((word) => question.includes(word))) inQuestion.push(entry)
    else if (words.every((word) => all.includes(word))) elsewhere.push(entry)
  }
  return [...inQuestion, ...elsewhere]
}
