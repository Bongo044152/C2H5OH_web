import { Plus } from 'lucide-react'
import type { Drone, Formation } from '../../types/project'
import { graphExtent, xyPoints } from '../../services/geometry'

export function Thumbnail({ formation, drones }: { formation: Formation; drones: Drone[] }) {
  const points = xyPoints(formation, drones)
  const extent = graphExtent(points)
  return (
    <svg className="thumbnail" viewBox="0 0 142 60" aria-hidden="true">
      <path
        className="thumb-grid"
        d="M0 15h142M0 30h142M0 45h142M26 0v60M49 0v60M71 0v60M93 0v60M116 0v60"
      />
      <path className="thumb-axis" d="M66 30h10m-5 -5v10" />
      {points.map((p) => (
        <circle key={p.key} cx={71 + (p.x / extent) * 23} cy={30 - (p.y / extent) * 23} r="3" />
      ))}
    </svg>
  )
}
export function FormationStrip({
  formations,
  drones,
  selected,
  onSelect,
  onAdd,
}: {
  formations: Formation[]
  drones: Drone[]
  selected?: string
  onSelect?: (key: string) => void
  onAdd?: () => void
}) {
  return (
    <div className="formation-strip" aria-label="隊形縮圖">
      {formations.map((f) => {
        const contents = (
          <>
            <Thumbnail formation={f} drones={drones} />
            <span className="thumb-meta">{f.kind === 'start' ? '起始' : '目標'}</span>
            <strong>{f.name || '尚未命名'}</strong>
          </>
        )
        return onSelect ? (
          <button
            key={f.key}
            type="button"
            aria-pressed={selected === undefined ? undefined : selected === f.key}
            aria-label={'選取隊形 ' + f.name}
            className={'thumb-card' + (selected === f.key ? ' active' : '')}
            onClick={() => onSelect(f.key)}
          >
            {contents}
          </button>
        ) : (
          <div key={f.key} className="thumb-card">
            {contents}
          </div>
        )
      })}
      {onAdd && (
        <button className="add-target" onClick={onAdd}>
          <Plus size={21} />
          新增目標隊形
        </button>
      )}
    </div>
  )
}
