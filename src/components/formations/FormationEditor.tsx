import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  Box,
  Focus,
  Grid2X2,
  Layers3,
  ListOrdered,
  Maximize,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react'
import { addTarget, changeFormation, writePoint } from '../../services/project'
import { availableTemplates, templatePoints, xyPoints, type Template } from '../../services/geometry'
import { useProject, editProject } from '../../store/project'
import { confirmAction } from '../../store/feedback'
import { axes, type Drone, type Formation } from '../../types/project'
import { NumberField } from '../common/NumberField'
import { SectionTitle } from '../common/UI'
import { FormationStrip } from './FormationStrip'
import Plot2D from './Plot2D'

const Plot3D = lazy(() => import('./Plot3D'))
const clampZoom = (v: number) => Math.min(6, Math.max(0.25, v))
export function FormationEditor({ initialKey }: { initialKey?: string }) {
  const formations = useProject((s) => s.config.formations)
  const drones = useProject((s) => s.config.drones)
  const [key, setKey] = useState(initialKey)
  const selected = formations.find((f) => f.key === key) ?? formations[0]
  function add() {
    const p = addTarget(useProject.getState().config)
    editProject(() => p)
    setKey(p.formations.at(-1)!.key)
  }
  return (
    <div className="stack">
      <section className="panel">
        <SectionTitle icon={Layers3} title="隊形清單">
          <span className="badge">{formations.length} 組</span>
        </SectionTitle>
        <FormationStrip
          formations={formations}
          drones={drones}
          selected={selected.key}
          onSelect={setKey}
          onAdd={add}
        />
      </section>
      <EditorBody key={selected.key} formation={selected} drones={drones} />
    </div>
  )
}
function EditorBody({ formation: f, drones }: { formation: Formation; drones: Drone[] }) {
  const [view, setView] = useState<'2D' | '3D'>('2D')
  const [selected, setSelected] = useState<string | null>(null)
  const [choice, setChoice] = useState<Template>('自訂')
  const [zoom, setZoom] = useState(1)
  const [reset, setReset] = useState(0)
  const [tableRevision, setTableRevision] = useState(0)
  const plot = useRef<HTMLDivElement>(null)
  const precision = useProject((s) => s.config.settings.precision)
  const options = availableTemplates(drones.length)
  const template = options.includes(choice) ? choice : '自訂'
  const points = xyPoints(f, drones)
  const visible = view === '2D' ? points.length : points.filter((p) => p.z !== null).length
  useEffect(() => {
    const el = plot.current
    function wheel(e: WheelEvent) {
      e.preventDefault()
      setZoom((z) => clampZoom(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))
    }
    el?.addEventListener('wheel', wheel, { passive: false })
    return () => el?.removeEventListener('wheel', wheel)
  }, [])
  function apply() {
    if (template === '自訂') return
    const run = () => {
      const points = templatePoints(useProject.getState().config.drones, template)
      if (!points) return
      editProject((p) => changeFormation(p, f.key, (item) => ({ ...item, points })))
      setTableRevision((v) => v + 1)
    }
    if (Object.values(f.points).some((p) => axes.some((a) => p[a] !== null)))
      confirmAction({
        title: '覆蓋目前隊形座標？',
        detail: '套用「' + template + '」會取代這組隊形的 XYZ 展示座標。',
        accept: '套用模板',
        onConfirm: run,
      })
    else run()
  }
  const props = { points, selected, onSelect: setSelected, zoom }
  return (
    <section className="panel formation-detail">
      <div className="formation-tools">
        <label className="field">
          隊形名稱
          <input
            value={f.name}
            aria-invalid={!f.name.trim()}
            onChange={(e) =>
              editProject((p) => changeFormation(p, f.key, (v) => ({ ...v, name: e.target.value })))
            }
          />
        </label>
        <label className="field">
          靜態圖形模板
          <select value={template} onChange={(e) => setChoice(e.target.value as Template)}>
            {options.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button disabled={template === '自訂'} onClick={apply}>
          套用模板
        </button>
        {f.kind === 'target' && (
          <button
            className="ghost remove-target"
            onClick={() =>
              confirmAction({
                title: '刪除目標隊形？',
                detail: '將移除「' + f.name + '」及此組座標。',
                accept: '刪除隊形',
                danger: true,
                onConfirm: () =>
                  editProject((p) => ({
                    ...p,
                    formations: p.formations.filter((v) => v.key !== f.key),
                  })),
              })
            }
          >
            <Trash2 size={16} />
            刪除目標隊形
          </button>
        )}
      </div>
      {!f.name.trim() && <p className="field-error">請輸入隊形名稱。</p>}
      <div className="editor-grid">
        <div className="chart-card">
          <div className="chart-bar">
            <h3>
              <Focus size={17} />
              {view === '2D' ? 'XY 平面俯視圖' : 'XYZ 三維視圖'}
            </h3>
            <div className="segmented">
              {(['2D', '3D'] as const).map((v) => (
                <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                  {v === '2D' ? <Grid2X2 size={14} /> : <Box size={14} />} {v}
                </button>
              ))}
            </div>
          </div>
          <div className="plot-wrap" ref={plot}>
            {view === '2D' ? (
              <Plot2D
                {...props}
                onMove={(key, x, y) => editProject((p) => writePoint(p, f.key, key, { x, y }))}
              />
            ) : (
              <Suspense fallback={<p>載入三維視圖中…</p>}>
                <Plot3D {...props} key={reset} />
              </Suspense>
            )}
            {visible === 0 && (
              <span className="plot-empty">尚無完整 {view === '2D' ? 'XY' : 'XYZ'} 座標</span>
            )}
          </div>
          <div className="chart-foot">
            <span>{view === '2D' ? '拖曳點位編輯 XY' : '拖曳或方向鍵旋轉視角'}</span>
            <div className="actions">
              <button
                aria-label="縮小圖形"
                disabled={zoom <= 0.25}
                onClick={() => setZoom((z) => clampZoom(z / 1.25))}
              >
                <Minus size={15} />
              </button>
              <span className="mono">{Math.round(zoom * 100)}%</span>
              <button
                aria-label="放大圖形"
                disabled={zoom >= 6}
                onClick={() => setZoom((z) => clampZoom(z * 1.25))}
              >
                <Plus size={15} />
              </button>
              <button
                aria-label="重設視角"
                title="重設視角"
                onClick={() => {
                  setZoom(1)
                  setReset((r) => r + 1)
                }}
              >
                <Maximize size={15} />
              </button>
            </div>
          </div>
        </div>
        <div className="coords">
          <div className="chart-bar">
            <h3>
              <ListOrdered size={17} />
              展示座標
            </h3>
            <span className="small muted">公尺 (m)</span>
          </div>
          <div className="table-wrap coord-scroll">
            <table>
              <thead>
                <tr>
                  <th>無人機 ID</th>
                  {axes.map((a) => (
                    <th key={a}>{a.toUpperCase()} (m)</th>
                  ))}
                </tr>
              </thead>
              <tbody key={tableRevision}>
                {drones.map((d) => (
                  <tr
                    key={d.key}
                    data-selected={selected === d.key}
                    onClick={() => setSelected(d.key)}
                    onFocus={() => setSelected(d.key)}
                  >
                    <td className="mono">{d.id || '—'}</td>
                    {axes.map((a) => (
                      <td key={a}>
                        <NumberField
                          fieldKey={f.key + '-' + d.key + a}
                          label={d.id + ' ' + a.toUpperCase() + ' (m)'}
                          value={f.points[d.key][a]}
                          precision={precision}
                          allowEmpty
                          onChange={(value) =>
                            editProject((p) => writePoint(p, f.key, d.key, { [a]: value }))
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
