import catalogJson from '../data/catalog.json'
import type { Catalog, Course, Question, Technology } from '../types/question'

export const catalog: Catalog = catalogJson

// Each file becomes its own chunk, downloaded only when its page is opened.
const loaders = import.meta.glob<Question[]>('../data/*/*.json', { import: 'default' })

export function findCourse(courseId?: string): Course | undefined {
  return catalog.courses.find((course) => course.id === courseId)
}

export function findTechnology(course?: Course, techId?: string): Technology | undefined {
  return course?.technologies.find((tech) => tech.id === techId)
}

export function countQuestions(technologies: Technology[]): number {
  return technologies.reduce((sum, tech) => sum + tech.questionCount, 0)
}

export async function loadQuestions(courseId: string, techId: string): Promise<Question[]> {
  const load = loaders[`../data/${courseId}/${techId}.json`]
  if (!load) throw new Error(`No questions found for ${courseId}/${techId}`)
  return load()
}
