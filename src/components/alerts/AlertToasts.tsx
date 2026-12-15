import { AlertTriangle, X } from 'lucide-react'
import { useProject } from '../../store/project'
import { useTelemetry } from '../../store/telemetry'
import { alertLabels, alertValue } from './AlertList'

export function AlertToasts() {
  const keys = useTelemetry((s) => s.toastKeys)
  const alerts = useTelemetry((s) => s.alerts)
  const dismiss = useTelemetry((s) => s.dismiss)
  const drones = useProject((s) => s.config.drones)
  return (
    <>
      {keys.map((key) => {
        const a = alerts.find((item) => item.key === key)
        if (!a) return null
        const id = drones.find((d) => d.key === a.droneKey)?.id || '—'
        const title = id + ' · ' + alertLabels[a.type]
        return (
          <div className="toast warning" key={key}>
            <AlertTriangle size={19} />
            <div>
              <strong>{title}</strong>
              <p>
                模擬數值 {alertValue(a)}，展示門檻 {alertValue(a, true)}。
              </p>
            </div>
            <button
              className="icon-btn"
              aria-label={'關閉通知 ' + title}
              onClick={() => dismiss(key)}
            >
              <X size={16} />
            </button>
          </div>
        )
      })}
    </>
  )
}
