import type { Project } from '../types/project'
import { normalized, projectProblem } from './project'

export const STORAGE_KEY = 'cleveros.web.project.v1'
export function readSaved(storage: Pick<Storage, 'getItem'>): Project | null {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('儲存內容無法解析為 JSON。')
  }
  const error = projectProblem(data)
  if (error) throw new Error(error)
  return normalized(data as Project)
}
export function writeSaved(storage: Pick<Storage, 'setItem'>, project: Project): Project {
  const data = normalized(project)
  const error = projectProblem(data)
  if (error) throw new Error(error)
  storage.setItem(STORAGE_KEY, JSON.stringify(data))
  return data
}
export function removeSaved(storage: Pick<Storage, 'removeItem'>) {
  storage.removeItem(STORAGE_KEY)
}
