import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BatteryLow, Check, Cpu, FlaskConical, RotateCcw, Unplug } from 'lucide-react'
import { FleetStatusTable } from '../components/monitoring/FleetStatusTable'
import { Detail } from '../components/monitoring/Detail'
import { AlertList } from '../components/alerts/AlertList'
import { Hint, SectionTitle } from '../components/common/UI'
import { useProject } from '../store/project'
import { confirmAction, notify } from '../store/feedback'
import { resetSimulation, runScenario } from '../store/runtime'
import type { Scenario } from '../types/monitoring'

export function MonitoringPage() {
  const [params] = useSearchParams()
  return (
    <MonitorBody
      key={params.toString()}
      initialKey={params.get('drone')}
      section={params.get('section')}
    />
  )
}
function MonitorBody({
  initialKey,
  section,
}: {
  initialKey: string | null
  section: string | null
}) {
  const drones = useProject((s) => s.config.drones)
  const settings = useProject((s) => s.config.settings)
  const [key, setKey] = useState(initialKey)
  const drone = drones.find((d) => d.key === key) ?? drones[0]
  useEffect(() => {
    if (initialKey)
      document
        .getElementById(section === 'alerts' ? 'current-alerts' : 'drone-detail')
        ?.scrollIntoView()
  }, [initialKey, section])
  const scenarios = [
    { action: 'lowBattery', label: '模擬低電量', icon: BatteryLow },
    { action: 'highCpu', label: '模擬 CPU 高負載', icon: Cpu },
    { action: 'disconnect', label: '模擬連線中斷', icon: Unplug },
    { action: 'restore', label: '恢復正常模擬狀態', icon: Check },
  ] as const
  function test(action: Scenario) {
    runScenario(drone.key, action)
    if (action === 'disconnect')
      notify(
        '已暫停此機的模擬更新',
        'success',
        '超過 ' + settings.timeout + ' 秒後，會出現連線中斷警告。',
      )
    else if (action === 'restore') notify('已恢復此機的正常模擬資料')
  }
  return (
    <div className="stack">
      <FleetStatusTable
        selected={drone.key}
        onSelect={(k) => {
          setKey(k)
          document.getElementById('drone-detail')?.scrollIntoView()
        }}
      />
      <Detail drone={drone} onSelect={setKey} />
      <AlertList />
      <section className="panel">
        <SectionTitle icon={FlaskConical} title="模擬異常測試" />
        <label className="field test-select">
          測試無人機
          <select value={drone.key} onChange={(e) => setKey(e.target.value)}>
            {drones.map((d) => (
              <option value={d.key} key={d.key}>
                {d.id || '—'}
              </option>
            ))}
          </select>
        </label>
        <div className="actions scenario-actions">
          {scenarios.map(({ action, label, icon: Icon }) => (
            <button key={action} disabled={!settings.simulation} onClick={() => test(action)}>
              <Icon size={16} />
              {label}
            </button>
          ))}
          <button
            disabled={!settings.simulation}
            onClick={() =>
              confirmAction({
                title: '重置 ' + drone.id + ' 的模擬資料？',
                detail: '此機會從初始展示讀值重新開始，並依目前門檻重新判定異常。',
                accept: '重置模擬資料',
                onConfirm: () => {
                  resetSimulation(drone.key)
                  notify('已重置 ' + drone.id + ' 的模擬資料')
                },
              })
            }
          >
            <RotateCcw size={16} />
            重置模擬資料
          </button>
        </div>
        <Hint>
          {settings.simulation
            ? '測試作用於選取的無人機。連線中斷會凍結最後讀值，逾時後才會出現警告。'
            : '目前尚無資料來源，可至系統設定開啟本機模擬。'}
        </Hint>
      </section>
    </div>
  )
}
