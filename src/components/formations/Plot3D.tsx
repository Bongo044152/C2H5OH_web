import { useRef, useState } from 'react'
import type { PlotProps } from './Plot2D'
import { graphExtent } from '../../services/geometry'

/** 正交投影。先繞 Z 軸旋轉，再依仰角投影，按鏡頭深度繪製點位。 */
export default function Plot3D({ points, selected, onSelect, zoom }: PlotProps) {
  const [angle, setAngle] = useState({ yaw: -0.65, tilt: 0.55 })
  const drag = useRef<{ x: number; y: number; yaw: number; tilt: number } | null>(null)
  const complete = points.flatMap((p) => (p.z === null ? [] : [{ ...p, z: p.z }]))
  const extent = graphExtent(complete, true)
  const scale = 89 * zoom
  function project(x: number, y: number, z: number) {
    const { yaw, tilt } = angle
    const side = x * Math.cos(yaw) - y * Math.sin(yaw)
    const depth = x * Math.sin(yaw) + y * Math.cos(yaw)
    return {
      x: 320 + side * scale,
      y: 209 - scale * (depth * Math.sin(tilt) + z * Math.cos(tilt)),
      depth: depth * Math.cos(tilt) - z * Math.sin(tilt),
    }
  }
  type Vec = [number, number, number]
  function line(a: Vec, b: Vec, color?: string) {
    const start = project(...a),
      end = project(...b)
    return (
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={color ?? '#2c4050'}
        strokeWidth={color ? 1.4 : 1}
      />
    )
  }
  const ends: { end: Vec; label: string; color: string }[] = [
    { end: [1.6, 0, 0], label: 'X', color: '#64dce6' },
    { end: [0, 1.6, 0], label: 'Y', color: '#70ddb7' },
    { end: [0, 0, 1.5], label: 'Z', color: '#eebe79' },
  ]
  return (
    <svg
      viewBox="0 0 640 368"
      className="plot orbit"
      role="group"
      aria-label="可旋轉 XYZ 三維圖"
      tabIndex={0}
      onKeyDown={(e) => {
        const delta: Record<string, [number, number]> = {
          ArrowLeft: [-0.1, 0],
          ArrowRight: [0.1, 0],
          ArrowUp: [0, 0.1],
          ArrowDown: [0, -0.1],
        }
        if (delta[e.key]) {
          e.preventDefault()
          const [yaw, tilt] = delta[e.key]
          setAngle((a) => ({
            yaw: a.yaw + yaw,
            tilt: Math.max(-1.4, Math.min(1.4, a.tilt + tilt)),
          }))
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        drag.current = { x: e.clientX, y: e.clientY, ...angle }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (d)
          setAngle({
            yaw: d.yaw + (e.clientX - d.x) * 0.009,
            tilt: Math.max(-1.4, Math.min(1.4, d.tilt + (e.clientY - d.y) * 0.008)),
          })
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onPointerCancel={() => {
        drag.current = null
      }}
      onLostPointerCapture={() => {
        drag.current = null
      }}
    >
      {Array.from({ length: 13 }, (_, i) => (i - 6) / 4).map((t) => (
        <g key={t}>
          {line([t, -1.5, 0], [t, 1.5, 0])}
          {line([-1.5, t, 0], [1.5, t, 0])}
        </g>
      ))}
      {ends.map((a) => {
        const p = project(...a.end)
        return (
          <g key={a.label}>
            {line([0, 0, 0], a.end, a.color)}
            <text x={p.x + 5} y={p.y - 4} fill={a.color}>
              {a.label}
            </text>
          </g>
        )
      })}
      {complete
        .map((p) => ({ p, screen: project(p.x / extent, p.y / extent, p.z / extent) }))
        .sort((a, b) => b.screen.depth - a.screen.depth)
        .map(({ p, screen }) => {
          const base = project(p.x / extent, p.y / extent, 0)
          return (
            <g
              key={p.key}
              className={'plot-point' + (p.key === selected ? ' selected' : '')}
              role="button"
              aria-label={'三維點位 ' + p.id}
              tabIndex={0}
              onPointerDown={(e) => {
                e.stopPropagation()
                onSelect(p.key)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSelect(p.key)
              }}
            >
              <line
                x1={base.x}
                y1={base.y}
                x2={screen.x}
                y2={screen.y}
                stroke="#649099"
                strokeDasharray="3 4"
              />
              <circle cx={screen.x} cy={screen.y} r="8" className="halo" />
              <circle cx={screen.x} cy={screen.y} r="4" className="dot" />
              <text x={screen.x + 10} y={screen.y - 8}>
                {p.id}
              </text>
            </g>
          )
        })}
    </svg>
  )
}
