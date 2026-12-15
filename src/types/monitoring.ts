import type { Drone, Point } from './project'

export type LinkState = 'online' | 'offline' | 'unknown'
export interface Sample {
  key: string
  lastUpdate: number | null
  latitude: number | null
  longitude: number | null
  local: Point
  speed: number | null
  altitude: number | null
  roll: number | null
  pitch: number | null
  yaw: number | null
  battery: number | null
  cpu: number | null
  mode: string | null
  gpsQuality: string | null
  latency: number | null
}
export interface Frame {
  samples: Record<string, Sample>
  leaderKey: string | null
}
export type Scenario = 'lowBattery' | 'highCpu' | 'disconnect' | 'restore'
export interface DataSource {
  configure: (drones: Drone[], now: number) => void
  tick: (now: number) => void
  scenario: (key: string, action: Scenario, now: number) => void
  reset: (key: string, now: number) => void
  read: () => Frame
}
export type AlertType = 'disconnect' | 'battery' | 'cpu'
export interface ActiveAlert {
  key: string
  droneKey: string
  type: AlertType
  value: number
  threshold: number
  since: number
}
