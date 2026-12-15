import type { DataSource, Frame, Sample, Scenario } from '../types/monitoring'
import type { Controller, Drone } from '../types/project'

interface Unit {
  index: number
  controller: Controller
  started: number
  sample: Sample
  low: boolean
  busy: boolean
  frozen: boolean
}
const bound = (v: number) => Math.max(0, Math.min(100, v))
const rounded = (v: number) => Math.round(v * 100) / 100
const demoMode = (controller: Controller) => '待命（' + controller + ' 模擬）'
function unit(key: string, controller: Controller, i: number, now: number): Unit {
  const hasGps = i % 4 !== 3
  return {
    index: i,
    controller,
    started: now,
    low: false,
    busy: false,
    frozen: false,
    sample: {
      key,
      lastUpdate: now,
      latitude: hasGps ? 24.1 + i * 0.00005 : null,
      longitude: hasGps ? 120.62 + i * 0.00004 : null,
      local: { x: (i % 5) - 2, y: i % 3, z: 0 },
      speed: 0,
      altitude: 0,
      roll: 0,
      pitch: 0,
      yaw: (i * 35) % 360,
      battery: 94 - (i % 14),
      cpu: 24 + (i % 12),
      mode: demoMode(controller),
      gpsQuality: hasGps ? '模擬 3D 定位' : null,
      latency: 18 + (i % 10),
    },
  }
}

/** 以注入的時間產生穩定可測的展示值，來源本身不啟動計時器。 */
export class MockSource implements DataSource {
  private units = new Map<string, Unit>()
  private leaderKey: string | null = null
  configure(drones: Drone[], now: number) {
    this.units = new Map(
      drones.map((d, i) => {
        const existing = this.units.get(d.key) ?? unit(d.key, d.controller, i, now)
        existing.controller = d.controller
        return [d.key, existing]
      }),
    )
    this.leaderKey = drones[0]?.key ?? null
  }
  private update(u: Unit, now: number) {
    if (u.frozen) return
    const elapsed = Math.max(0, now - u.started) / 1000
    const wave = elapsed * 0.39 + u.index
    u.sample = {
      ...u.sample,
      mode: demoMode(u.controller),
      lastUpdate: now,
      battery: rounded(bound((u.low ? 12 : 94 - (u.index % 14)) - elapsed * 0.004)),
      cpu: rounded(bound(u.busy ? 97 + Math.sin(wave) : 27 + (u.index % 18) + 4 * Math.sin(wave))),
      latency: Math.round(20 + (u.index % 10) + 4 * Math.cos(wave)),
    }
  }
  tick(now: number) {
    for (const u of this.units.values()) this.update(u, now)
  }
  scenario(key: string, action: Scenario, now: number) {
    const u = this.units.get(key)
    if (!u) return
    if (action === 'restore') {
      u.low = false
      u.busy = false
      u.frozen = false
      this.update(u, now)
      return
    }
    if (action === 'disconnect') {
      u.frozen = true
      return
    }
    if (action === 'lowBattery') u.low = true
    if (action === 'highCpu') u.busy = true
    this.update(u, now)
  }
  reset(key: string, now: number) {
    const u = this.units.get(key)
    if (u) this.units.set(key, unit(key, u.controller, u.index, now))
  }
  read(): Frame {
    return {
      leaderKey: this.leaderKey,
      samples: Object.fromEntries([...this.units].map(([key, u]) => [key, u.sample])),
    }
  }
}
