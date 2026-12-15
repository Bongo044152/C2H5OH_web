import {
  axes,
  controllers,
  type Axis,
  type Drone,
  type Formation,
  type Point,
  type Project,
  type Settings,
} from '../types/project'

export const DEMO_LIMIT = 64
export const defaultSettings: Settings = {
  batteryMin: 20,
  cpuMax: 90,
  timeout: 5,
  precision: 2,
  simulation: true,
}
export const emptyPoint = (): Point => ({ x: null, y: null, z: null })
export const newKey = () => crypto.randomUUID()
export const displayId = (prefix: string, n: number) =>
  prefix.trim() + '_' + String(n).padStart(2, '0')

export function emptyProject(): Project {
  return {
    version: 1,
    mission: '',
    prefix: 'UAV',
    drones: [],
    nextTarget: 1,
    formations: [{ key: newKey(), kind: 'start', name: '起始隊形', points: {} }],
    settings: { ...defaultSettings },
  }
}

export function countFrom(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null
  const value = Number(text)
  return Number.isSafeInteger(value) && value >= 1 && value <= DEMO_LIMIT ? value : null
}

export function resizeFleet(project: Project, count: number): Project {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > DEMO_LIMIT ||
    count === project.drones.length
  )
    return project
  const drones = project.drones.slice(0, count)
  const used = new Set(drones.map((d) => d.id.trim()))
  let index = drones.length + 1
  while (drones.length < count) {
    let id = displayId(project.prefix || 'UAV', index++)
    while (used.has(id)) id = displayId(project.prefix || 'UAV', index++)
    drones.push({ key: newKey(), id, controller: 'PX4' })
    used.add(id)
  }
  const formations = project.formations.map((f) => ({
    ...f,
    points: Object.fromEntries(drones.map((d) => [d.key, f.points[d.key] ?? emptyPoint()])),
  }))
  return { ...project, drones, formations }
}

export function idProblems(drones: Drone[]): Map<string, string> {
  const counts = new Map<string, number>()
  drones.forEach((d) => counts.set(d.id.trim(), (counts.get(d.id.trim()) ?? 0) + 1))
  const issues = new Map<string, string>()
  for (const drone of drones) {
    const id = drone.id.trim()
    if (!id) issues.set(drone.key, '請輸入無人機 ID。')
    else if (counts.get(id)! > 1) issues.set(drone.key, '此 ID 已重複。')
  }
  return issues
}

export function fleetProblem(p: Project): string | undefined {
  if (!countFrom(String(p.drones.length))) return '請先設定有效的無人機數量。'
  if (!p.prefix.trim()) return '請輸入 ID 前綴。'
  return idProblems(p.drones).values().next().value
}

export function normalized(p: Project): Project {
  const { batteryMin, cpuMax, timeout, precision, simulation } = p.settings
  return {
    version: 1,
    mission: p.mission.trim(),
    prefix: p.prefix.trim(),
    nextTarget: p.nextTarget,
    settings: { batteryMin, cpuMax, timeout, precision, simulation },
    drones: p.drones.map((d) => ({ key: d.key, id: d.id.trim(), controller: d.controller })),
    formations: p.formations.map((f) => ({
      key: f.key,
      kind: f.kind,
      name: f.name.trim(),
      points: Object.fromEntries(
        Object.entries(f.points).map(([key, { x, y, z }]) => [key, { x, y, z }]),
      ),
    })),
  }
}

export function changeFormation(
  p: Project,
  key: string,
  edit: (f: Formation) => Formation,
): Project {
  return { ...p, formations: p.formations.map((f) => (f.key === key ? edit(f) : f)) }
}

export function writePoint(
  p: Project,
  key: string,
  droneKey: string,
  values: Partial<Record<Axis, number | null>>,
): Project {
  return changeFormation(p, key, (f) => ({
    ...f,
    points: { ...f.points, [droneKey]: { ...f.points[droneKey], ...values } },
  }))
}
export function addTarget(p: Project): Project {
  const target: Formation = {
    key: newKey(),
    name: '目標隊形 ' + p.nextTarget,
    kind: 'target',
    points: Object.fromEntries(p.drones.map((d) => [d.key, emptyPoint()])),
  }
  return { ...p, formations: [...p.formations, target], nextTarget: p.nextTarget + 1 }
}

const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const named = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const percent = (v: unknown) => finite(v) && v >= 0 && v <= 100

/** 同一個驗證器檢查表單儲存與不受信任的本機 JSON。空座標以 null 保存。 */
export function projectProblem(p: unknown): string | undefined {
  if (!record(p) || p.version !== 1) return '設定版本無法辨識。'
  if (!named(p.mission)) return '請輸入任務名稱。'
  if (!named(p.prefix)) return '請輸入 ID 前綴。'
  if (!Array.isArray(p.drones) || !countFrom(String(p.drones.length))) return '無人機數量無效。'
  const droneKeys = new Set<string>()
  const ids = new Set<string>()
  for (const d of p.drones as unknown[]) {
    if (!record(d) || !named(d.key) || droneKeys.has(d.key)) return '無人機內部識別碼無效或重複。'
    if (!named(d.id) || ids.has(d.id.trim())) return '無人機 ID 不可空白或重複。'
    if (!controllers.some((c) => c === d.controller)) return '飛控類型無效。'
    ids.add(d.id.trim())
    droneKeys.add(d.key)
  }
  if (!Array.isArray(p.formations) || !p.formations.length) return '缺少起始隊形。'
  const formationKeys = new Set<string>()
  let starts = 0
  for (const f of p.formations as unknown[]) {
    if (!record(f) || !named(f.key) || formationKeys.has(f.key) || !named(f.name))
      return '請檢查隊形名稱及識別碼。'
    formationKeys.add(f.key)
    if (f.kind === 'start') starts++
    else if (f.kind !== 'target') return '隊形類型無效。'
    const points = f.points
    if (!record(points) || Object.keys(points).length !== droneKeys.size)
      return '隊形點位與機群數量不一致。'
    for (const key of droneKeys) {
      const point = points[key]
      if (
        !Object.hasOwn(points, key) ||
        !record(point) ||
        !axes.every((a) => point[a] === null || finite(point[a]))
      )
        return '隊形座標無效。'
    }
  }
  if (
    starts !== 1 ||
    !finite(p.nextTarget) ||
    !Number.isSafeInteger(p.nextTarget) ||
    p.nextTarget < 1
  )
    return '起始隊形或目標編號無效。'
  const s = p.settings
  if (
    !record(s) ||
    !percent(s.batteryMin) ||
    !percent(s.cpuMax) ||
    !finite(s.timeout) ||
    s.timeout <= 0 ||
    !finite(s.precision) ||
    !Number.isInteger(s.precision) ||
    s.precision < 0 ||
    s.precision > 6 ||
    typeof s.simulation !== 'boolean'
  )
    return '系統設定數值無效。'
}
