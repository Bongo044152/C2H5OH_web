import { create } from 'zustand'
import { emptyProject } from '../services/project'
import type { Project } from '../types/project'

type Stage = 'setup' | 'ready' | 'damaged'
interface ProjectState {
  config: Project
  stage: Stage
  storageError: string
  dirty: boolean
  fieldIssues: Record<string, string>
  edit: (change: (draft: Project) => Project) => void
  fieldIssue: (key: string, issue?: string) => void
}
export const useProject = create<ProjectState>((set) => ({
  config: emptyProject(),
  stage: 'setup',
  storageError: '',
  dirty: false,
  fieldIssues: {},
  edit: (change) =>
    set((s) => {
      const config = change(s.config)
      return config === s.config ? s : { config, dirty: true }
    }),
  fieldIssue: (key, issue) =>
    set((s) => {
      if (s.fieldIssues[key] === issue) return s
      const all = { ...s.fieldIssues }
      if (issue) all[key] = issue
      else delete all[key]
      return { fieldIssues: all }
    }),
}))
export const editProject = (change: (draft: Project) => Project) =>
  useProject.getState().edit(change)
