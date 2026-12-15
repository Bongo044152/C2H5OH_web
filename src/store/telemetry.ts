import { create } from 'zustand'
import type { ActiveAlert, Frame, LinkState } from '../types/monitoring'

interface MonitorState extends Frame {
  links: Record<string, LinkState>
  alerts: ActiveAlert[]
  toastKeys: string[]
  dismiss: (key: string) => void
}
export const emptyFrame = (): Omit<MonitorState, 'dismiss'> => ({
  samples: {},
  leaderKey: null,
  links: {},
  alerts: [],
  toastKeys: [],
})
export const useTelemetry = create<MonitorState>((set) => ({
  ...emptyFrame(),
  dismiss: (key) => set((s) => ({ toastKeys: s.toastKeys.filter((k) => k !== key) })),
}))
