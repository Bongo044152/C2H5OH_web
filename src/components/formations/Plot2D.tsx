import { useRef, useState, type PointerEvent } from 'react'
import { graphExtent, gridSpacing, type PlotPoint } from '../../services/geometry'

export interface PlotProps {
  points: PlotPoint[]
  selected: string | null
  onSelect: (key: string) => void
  zoom: number
}
interface Drag {
  key: string
  pointer: number
  startX: number
  startY: number
  x: number
  y: number
  scale: number
}
const w = 640,
  h = 368
function cursor(event: PointerEvent<SVGSVGElement | SVGGElement>, svg: SVGSVGElement) {
  const m = svg.getScreenCTM()!
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse())
}
export default function Plot2D({
  points,
  selected,
  onSelect,
  zoom,
  onMove,
}: PlotProps & { onMove: (key: string, x: number, y: number) => void }) {
  const ref = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const [frozen, setFrozen] = useState<number | null>(null)
  const extent = frozen ?? graphExtent(points)
  const scale = ((h * 0.34) / extent) * zoom
  const spacing = gridSpacing(48 / scale)
  const step = spacing * scale
  const xs = Array.from(
    { length: 2 * Math.floor(w / 2 / step) + 1 },
    (_, i) => i - Math.floor(w / 2 / step),
  )
  const ys = Array.from(
    { length: 2 * Math.floor(h / 2 / step) + 1 },
    (_, i) => i - Math.floor(h / 2 / step),
  )
  const tick = (n: number) => Number((n * spacing).toPrecision(3))
  function finish() {
    drag.current = null
    setFrozen(null)
  }
  return (
    <svg
      ref={ref}
      className="plot"
      viewBox={'0 0 ' + w + ' ' + h}
      role="group"
      aria-label="可編輯 XY 俯視圖"
      onPointerMove={(e) => {
        const d = drag.current
        if (!d || !ref.current || e.pointerId !== d.pointer) return
        const p = cursor(e, ref.current)
        if (Math.abs(p.x - d.startX) + Math.abs(p.y - d.startY) < 1) return
        onMove(
          d.key,
          Number((d.x + (p.x - d.startX) / d.scale).toFixed(4)),
          Number((d.y - (p.y - d.startY) / d.scale).toFixed(4)),
        )
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
    >
      {xs.map((i) => (
        <g key={i}>
          <line
            className={i ? 'gridline' : 'axisline'}
            x1={w / 2 + i * step}
            x2={w / 2 + i * step}
            y1="0"
            y2={h}
          />
          {!!i && (
            <text className="tick" x={w / 2 + i * step + 3} y={h / 2 + 15}>
              {tick(i)}
            </text>
          )}
        </g>
      ))}
      {ys.map((i) => (
        <g key={i}>
          <line
            className={i ? 'gridline' : 'axisline'}
            x1="0"
            x2={w}
            y1={h / 2 - i * step}
            y2={h / 2 - i * step}
          />
          {!!i && (
            <text className="tick" x={w / 2 + 5} y={h / 2 - i * step - 4}>
              {tick(i)}
            </text>
          )}
        </g>
      ))}
      <circle className="origin" cx={w / 2} cy={h / 2} r="3" />
      <text className="tick" x={w / 2 + 5} y={h / 2 + 15}>
        0
      </text>
      <text className="axis-label" x={w - 39} y={h / 2 - 8}>
        X (m)
      </text>
      <text className="axis-label" x={w / 2 + 8} y="18">
        Y (m)
      </text>
      {points.map((p) => (
        <g
          key={p.key}
          role="button"
          aria-label={'點位 ' + p.id}
          tabIndex={0}
          aria-pressed={selected === p.key}
          transform={'translate(' + (w / 2 + p.x * scale) + ' ' + (h / 2 - p.y * scale) + ')'}
          className={'plot-point' + (selected === p.key ? ' selected' : '')}
          onFocus={() => onSelect(p.key)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onSelect(p.key)
            }
          }}
          onPointerDown={(e) => {
            if (!ref.current || e.button !== 0) return
            e.preventDefault()
            e.currentTarget.focus({ preventScroll: true })
            onSelect(p.key)
            const pos = cursor(e, ref.current)
            setFrozen(extent)
            drag.current = {
              key: p.key,
              startX: pos.x,
              startY: pos.y,
              x: p.x,
              y: p.y,
              scale,
              pointer: e.pointerId,
            }
            ref.current.setPointerCapture(e.pointerId)
          }}
        >
          <circle r="13" className="hit" />
          <circle r="8" className="halo" />
          <circle r="4" className="dot" />
          <text x="11" y="-9">
            {p.id}
          </text>
        </g>
      ))}
    </svg>
  )
}
