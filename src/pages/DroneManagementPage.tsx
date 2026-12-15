import { useState } from 'react'
import { Drone } from '../components/common/DroneIcon'
import { FleetCount } from '../components/drones/FleetCount'
import { FleetEditor } from '../components/drones/FleetEditor'
import { SectionTitle } from '../components/common/UI'
import { countFrom, resizeFleet } from '../services/project'
import { confirmAction } from '../store/feedback'
import { editProject, useProject } from '../store/project'

export function DroneManagementPage() {
  const length = useProject((s) => s.config.drones.length)
  const [text, setText] = useState(String(length))
  const value = countFrom(text)
  function resize() {
    if (value === null) return
    const run = () => editProject((p) => resizeFleet(p, value))
    if (value < length)
      confirmAction({
        title: '減少無人機數量？',
        detail: '將移除最後 ' + (length - value) + ' 架無人機，並從每組隊形移除對應座標。',
        accept: '確認減少',
        danger: true,
        onConfirm: run,
      })
    else run()
  }
  return (
    <div className="stack">
      <section className="panel">
        <SectionTitle icon={Drone} title="機群規模" />
        <div className="actions count-actions">
          <FleetCount text={text} onChange={setText} />
          <button
            className="primary"
            disabled={value === null || value === length}
            onClick={resize}
          >
            更新數量
          </button>
        </div>
      </section>
      <FleetEditor />
    </div>
  )
}
