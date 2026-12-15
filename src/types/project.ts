export const controllers = ['PX4', 'ArduPilot'] as const
export type Controller = (typeof controllers)[number]
export interface Drone {
  key: string
  id: string
  controller: Controller
}
export const axes = ['x', 'y', 'z'] as const
export type Axis = (typeof axes)[number]
export type Point = Record<Axis, number | null>
export interface Formation {
  key: string
  kind: 'start' | 'target'
  name: string
  points: Record<string, Point>
}
export interface Settings {
  batteryMin: number
  cpuMax: number
  timeout: number
  precision: number
  simulation: boolean
}
export interface Project {
  version: 1
  mission: string
  prefix: string
  drones: Drone[]
  formations: Formation[]
  nextTarget: number
  settings: Settings
}
