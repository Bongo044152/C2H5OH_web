import type { ActiveAlert, AlertType, Frame, LinkState } from '../types/monitoring'
import type { Settings } from '../types/project'

export function assessFrame(
  frame: Frame,
  settings: Settings,
  now: number,
  previous: ActiveAlert[],
) {
  const links: Record<string, LinkState> = {}
  const alerts: ActiveAlert[] = []
  const episodes = new Map(previous.map((a) => [a.key, a.since]))
  function add(droneKey: string, type: AlertType, value: number, threshold: number) {
    const key = droneKey + ':' + type
    alerts.push({ key, droneKey, type, value, threshold, since: episodes.get(key) ?? now })
  }
  for (const s of Object.values(frame.samples)) {
    if (s.lastUpdate === null) {
      links[s.key] = 'unknown'
      continue
    }
    const age = Math.max(0, now - s.lastUpdate) / 1000
    if (age > settings.timeout) {
      links[s.key] = 'offline'
      add(s.key, 'disconnect', age, settings.timeout)
      continue
    }
    links[s.key] = 'online'
    if (s.battery !== null && s.battery < settings.batteryMin)
      add(s.key, 'battery', s.battery, settings.batteryMin)
    if (s.cpu !== null && s.cpu > settings.cpuMax) add(s.key, 'cpu', s.cpu, settings.cpuMax)
  }
  return { links, alerts }
}
export function nextToastKeys(previous: ActiveAlert[], alerts: ActiveAlert[], open: string[]) {
  const active = new Set(alerts.map((a) => a.key))
  const existed = new Set(previous.map((a) => a.key))
  return [
    ...open.filter((key) => active.has(key)),
    ...alerts.filter((a) => !existed.has(a.key)).map((a) => a.key),
  ]
}
