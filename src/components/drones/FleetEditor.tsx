import { Cpu, WandSparkles } from 'lucide-react'
import { Drone as DroneIcon } from '../common/DroneIcon'
import { controllers, type Controller, type Drone } from '../../types/project'
import { displayId, idProblems } from '../../services/project'
import { editProject, useProject } from '../../store/project'
import { confirmAction } from '../../store/feedback'
import { SectionTitle } from '../common/UI'

export function FleetEditor() {
  const drones = useProject((s) => s.config.drones)
  const prefix = useProject((s) => s.config.prefix)
  const issues = idProblems(drones)
  function update(key: string, changes: Partial<Pick<Drone, 'id' | 'controller'>>) {
    editProject((p) => ({
      ...p,
      drones: p.drones.map((d) => (d.key === key ? { ...d, ...changes } : d)),
    }))
  }
  function batch(controller: Controller) {
    editProject((p) => ({ ...p, drones: p.drones.map((d) => ({ ...d, controller })) }))
  }
  function generate() {
    const run = () =>
      editProject((p) => ({
        ...p,
        drones: p.drones.map((d, i) => ({ ...d, id: displayId(p.prefix, i + 1) })),
      }))
    if (drones.some((d, i) => d.id.trim() && d.id.trim() !== displayId(prefix, i + 1))) {
      confirmAction({
        title: '重新產生無人機 ID？',
        detail: '新的流水編號會覆蓋目前的顯示 ID。每架無人機的隊形座標會保留。',
        accept: '重新產生',
        onConfirm: run,
      })
    } else run()
  }
  return (
    <section className="panel">
      <SectionTitle icon={Cpu} title="飛控與識別資料">
        <span className="badge">{drones.length} 架</span>
      </SectionTitle>
      <div className="fleet-tools">
        <div className="actions">
          <label className="field">
            ID 前綴
            <input
              aria-invalid={!prefix.trim()}
              value={prefix}
              onBlur={() => {
                if (prefix !== prefix.trim())
                  editProject((p) => ({ ...p, prefix: p.prefix.trim() }))
              }}
              onChange={(e) => editProject((p) => ({ ...p, prefix: e.target.value }))}
            />
          </label>
          <button disabled={!prefix.trim()} onClick={generate}>
            <WandSparkles size={16} />
            自動產生 ID
          </button>
        </div>
        <div className="actions">
          {controllers.map((c) => (
            <button key={c} onClick={() => batch(c)}>
              全部設為 {c}
            </button>
          ))}
        </div>
      </div>
      {!prefix.trim() && <p className="field-error">請輸入 ID 前綴。</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>編號</th>
              <th>無人機 ID</th>
              <th>飛控類型</th>
            </tr>
          </thead>
          <tbody>
            {drones.map((d, i) => (
              <tr key={d.key}>
                <td className="ordinal mono">
                  <DroneIcon size={16} /> {String(i + 1).padStart(2, '0')}
                </td>
                <td>
                  <input
                    aria-label={'第 ' + (i + 1) + ' 架無人機 ID'}
                    value={d.id}
                    aria-invalid={issues.has(d.key)}
                    onChange={(e) => update(d.key, { id: e.target.value })}
                    onBlur={() => {
                      if (d.id !== d.id.trim()) update(d.key, { id: d.id.trim() })
                    }}
                  />
                  {issues.has(d.key) && <span className="field-error">{issues.get(d.key)}</span>}
                </td>
                <td>
                  <select
                    aria-label={'第 ' + (i + 1) + ' 架飛控類型'}
                    value={d.controller}
                    onChange={(e) => update(d.key, { controller: e.target.value as Controller })}
                  >
                    {controllers.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted table-note">
        顯示 ID 僅供本平台辨識，與 MAVLink System ID 分開管理。
      </p>
    </section>
  )
}
