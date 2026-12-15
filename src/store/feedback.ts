import { create } from 'zustand'

export type Feedback = {
  key: string
  kind: 'success' | 'error' | 'warning'
  title: string
  detail?: string
}
interface Confirmation {
  title: string
  detail: string
  accept: string
  onConfirm: () => void
  danger?: boolean
}
interface FeedbackState {
  messages: Feedback[]
  dialog: Confirmation | null
  show: (message: Feedback) => void
  dismiss: (key: string) => void
  ask: (dialog: Confirmation) => void
  close: () => void
}
export const useFeedback = create<FeedbackState>((set) => ({
  messages: [],
  dialog: null,
  show: (message) =>
    set((s) => ({ messages: [...s.messages.filter((m) => m.key !== message.key), message] })),
  dismiss: (key) => set((s) => ({ messages: s.messages.filter((m) => m.key !== key) })),
  ask: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}))
export const confirmAction = (dialog: Confirmation) => useFeedback.getState().ask(dialog)
export const notify = (title: string, kind: Feedback['kind'] = 'success', detail?: string) =>
  useFeedback.getState().show({ key: 'action', kind, title, detail })
