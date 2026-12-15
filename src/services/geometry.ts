import type { Drone, Formation, Point } from '../types/project'

const minimumPoints = { 自訂: 0, 方形: 4, 直線: 2, 圓形: 3, 'V 形': 3 } as const
export type Template = keyof typeof minimumPoints
const templateNames = Object.keys(minimumPoints) as Template[]

export function availableTemplates(count: number): Template[] {
  return templateNames.filter((name) => count >= minimumPoints[name])
}

type XY = [number, number]
const vertices: Record<Exclude<Template, '自訂' | '圓形'>, XY[]> = {
  方形: [[-4, 4], [4, 4], [4, -4], [-4, -4]],
  直線: [[-4, 0], [4, 0]],
  'V 形': [[-4, 2], [0, -2], [4, 2]],
}

/** 每條邊從頂點開始取樣，多出的點分配到邊上，保留所有轉角。 */
function sampleEdges(corners: XY[], count: number, closed: boolean): XY[] {
  const edgeCount = closed ? corners.length : corners.length - 1
  const intervals = closed ? count : count - 1
  const perEdge = Math.floor(intervals / edgeCount)
  const remainder = intervals % edgeCount
  const points: XY[] = []
  for (let edge = 0; edge < edgeCount; edge++) {
    const [x, y] = corners[edge]
    const [endX, endY] = corners[(edge + 1) % corners.length]
    const steps = perEdge + (edge < remainder ? 1 : 0)
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      points.push([x + (endX - x) * t, y + (endY - y) * t])
    }
  }
  if (!closed) points.push(corners[corners.length - 1])
  return points
}

/** 輸出靜態圖案上的展示點，座標單位為公尺。 */
export function templatePoints(
  drones: Drone[],
  template: Exclude<Template, '自訂'>,
): Record<string, Point> | null {
  const count = drones.length
  if (count < minimumPoints[template]) return null
  const positions =
    template === '圓形'
      ? drones.map((_, i): XY => {
          const angle = (2 * Math.PI * i) / count
          return [4 * Math.cos(angle), 4 * Math.sin(angle)]
        })
      : sampleEdges(vertices[template], count, template === '方形')
  return Object.fromEntries(
    drones.map((d, i) => {
      const [x, y] = positions[i]
      return [d.key, { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)), z: 0 }]
    }),
  )
}

export interface PlotPoint {
  key: string
  id: string
  x: number
  y: number
  z: number | null
}
export function xyPoints(f: Formation, drones: Drone[]): PlotPoint[] {
  return drones.flatMap((d) => {
    const p = f.points[d.key]
    return p && p.x !== null && p.y !== null
      ? [{ key: d.key, id: d.id, x: p.x, y: p.y, z: p.z }]
      : []
  })
}
export function graphExtent(points: PlotPoint[], useZ = false) {
  return points.reduce(
    (max, p) => Math.max(max, Math.abs(p.x), Math.abs(p.y), useZ ? Math.abs(p.z ?? 0) : 0),
    3,
  )
}
export function gridSpacing(value: number) {
  const base = 10 ** Math.floor(Math.log10(value))
  return ([1, 2, 5, 10].find((n) => n >= value / base) ?? 10) * base
}
