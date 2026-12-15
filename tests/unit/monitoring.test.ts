import { afterEach, describe, expect, it, vi } from 'vitest'
import { MockSource } from '../../src/mock/MockSource'
import { assessFrame, nextToastKeys } from '../../src/services/alerts'
import { defaultSettings, emptyProject, resizeFleet } from '../../src/services/project'
import { useProject } from '../../src/store/project'
import { useTelemetry } from '../../src/store/telemetry'
import { runScenario, startMonitoring } from '../../src/store/runtime'

function seeded(n = 2) {
  const source = new MockSource(),
    { drones } = resizeFleet(emptyProject(), n)
  source.configure(drones, 0)
  return { source, drones, first: drones[0].key, second: drones[1]?.key }
}
describe('獨立模擬來源', () => {
  it('空機群沒有資料，也沒有 Leader', () =>
    expect(new MockSource().read()).toEqual({ samples: {}, leaderKey: null }))
  it('每機保有獨立讀值，只更新展示用動態欄位', () => {
    const { source, first, second } = seeded()
    const before = source.read().samples[first]
    source.tick(5000)
    const after = source.read().samples[first]
    expect(after.lastUpdate).toBe(5000)
    expect(after.battery!).toBeLessThan(before.battery!)
    expect(after.cpu).not.toBe(before.cpu)
    expect(after.latency).not.toBe(before.latency)
    for (const field of [
      'latitude',
      'longitude',
      'local',
      'speed',
      'altitude',
      'roll',
      'pitch',
      'yaw',
    ] as const)
      expect(after[field]).toEqual(before[field])
    expect(after.cpu).not.toBe(source.read().samples[second].cpu)
    source.tick(1e10)
    expect(source.read().samples[first].battery).toBe(0)
  })
  it('故障、恢復與重新命名保留各自的狀態', () => {
    const { source, drones, first, second } = seeded()
    source.scenario(first, 'lowBattery', 100)
    source.scenario(second, 'highCpu', 200)
    source.configure([{ ...drones[0], id: '新 ID' }, drones[1]], 400)
    expect(source.read().leaderKey).toBe(first)
    expect(source.read().samples[first].battery!).toBeLessThan(20)
    source.scenario(first, 'disconnect', 450)
    const saved = source.read().samples[first]
    source.tick(8000)
    expect(source.read().samples[first]).toBe(saved)
    source.scenario(first, 'restore', 8000)
    expect(source.read().samples[first].battery!).toBeGreaterThan(20)
    expect(source.read().samples[second].cpu!).toBeGreaterThan(90)
    source.configure([drones[1]], 9000)
    expect(source.read().samples[first]).toBeUndefined()
    source.reset(second, 9010)
    expect(source.read().samples[second].cpu!).toBeLessThan(90)
  })
  it('模擬資料可表示缺失 GPS', () => {
    const { source, drones } = seeded(4)
    expect(source.read().samples[drones[3].key].latitude).toBeNull()
  })
})

describe('警告生命週期', () => {
  it('使用嚴格門檻且缺值不被視為零', () => {
    const { source, first } = seeded(1)
    const frame = source.read()
    frame.samples[first] = { ...frame.samples[first], battery: 20, cpu: 90 }
    expect(assessFrame(frame, defaultSettings, 5000, []).alerts).toEqual([])
    const stale = assessFrame(frame, defaultSettings, 5001, [])
    expect(stale.links[first]).toBe('offline')
    expect(stale.alerts.map((a) => a.type)).toEqual(['disconnect'])
    frame.samples[first] = { ...frame.samples[first], battery: null, cpu: null, lastUpdate: null }
    expect(assessFrame(frame, defaultSettings, 8000, [])).toEqual({
      links: { [first]: 'unknown' },
      alerts: [],
    })
  })
  it('維持發生時間、關閉通知、解除後再次通知', () => {
    const { source, first } = seeded(1)
    source.scenario(first, 'lowBattery', 1)
    const a = assessFrame(source.read(), defaultSettings, 1, []).alerts
    expect(nextToastKeys([], a, [])).toEqual([a[0].key])
    const b = assessFrame(source.read(), defaultSettings, 2000, a).alerts
    expect(b[0].since).toBe(1)
    expect(nextToastKeys(a, b, [])).toEqual([])
    source.scenario(first, 'restore', 2100)
    expect(assessFrame(source.read(), defaultSettings, 2100, b).alerts).toEqual([])
    source.scenario(first, 'lowBattery', 2200)
    const c = assessFrame(source.read(), defaultSettings, 2200, []).alerts
    expect(c[0].since).toBe(2200)
    expect(nextToastKeys([], c, [])).toEqual([a[0].key])
  })
})
describe('全站模擬時鐘', () => {
  afterEach(() => vi.useRealTimers())
  it('使用一個計時器，模式關閉及離開會清理時鐘、資料與通知', () => {
    vi.useFakeTimers()
    const config = resizeFleet(emptyProject(), 10)
    useProject.setState({ config, stage: 'setup', dirty: false })
    const stop = startMonitoring()
    try {
      expect(vi.getTimerCount()).toBe(0)
      useProject.setState({ stage: 'ready' })
      expect(vi.getTimerCount()).toBe(1)
      expect(startMonitoring()).toBe(stop)
      expect(vi.getTimerCount()).toBe(1)
      runScenario(config.drones[0].key, 'lowBattery')
      expect(useTelemetry.getState().alerts).toHaveLength(1)
      expect(useProject.getState().dirty).toBe(false)
      useProject.getState().edit((p) => ({ ...p, drones: p.drones.map((d) => ({ ...d })) }))
      expect(vi.getTimerCount()).toBe(1)
      useProject.getState().edit((p) => ({ ...p, settings: { ...p.settings, simulation: false } }))
      expect(vi.getTimerCount()).toBe(0)
      expect(useTelemetry.getState().samples).toEqual({})
      expect(useTelemetry.getState().toastKeys).toEqual([])
      useProject.getState().edit((p) => ({ ...p, settings: { ...p.settings, simulation: true } }))
      expect(vi.getTimerCount()).toBe(1)
    } finally {
      stop()
    }
    expect(vi.getTimerCount()).toBe(0)
  })
})
