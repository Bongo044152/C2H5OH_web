import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { ActiveAlert, AlertType } from '../../types/monitoring'
import { useProject } from '../../store/project'
import { useTelemetry } from '../../store/telemetry'
import { dateText, valueText } from '../monitoring/Status'
import { SectionTitle } from '../common/UI'

export const alertLabels: Record<AlertType, string> = {
  disconnect: '無人機連線中斷',
  battery: '電池電量過低',
  cpu: 'CPU 負載過高',
}
export function alertValue(alert: ActiveAlert, limit = false) {
  const raw = limit ? alert.threshold : alert.value
  return valueText(raw, alert.type === 'disconnect' ? ' 秒' : '%', 2)
}
export function AlertList({ summary = false }: { summary?: boolean }) {
  const alerts = useTelemetry((s) => s.alerts)
  const drones = useProject((s) => s.config.drones)
  const enabled = useProject((s) => s.config.settings.simulation)
  return (
    <section className="panel" id={summary ? undefined : 'current-alerts'}>
      <SectionTitle icon={AlertTriangle} title={summary ? '異常警告摘要' : '目前異常警告'} />
      {alerts.length === 0 ? (
        <div className={'normal-state ' + (!enabled ? 'muted' : '')}>
          <CheckCircle2 size={18} />
          {enabled ? '目前沒有異常警告' : '目前尚無資料來源'}
        </div>
      ) : summary ? (
        <ul className="alert-summary">
          {alerts.map((a) => (
            <li key={a.key}>
              <Link to={'/monitor?drone=' + encodeURIComponent(a.droneKey) + '&section=alerts'}>
                <strong>{drones.find((d) => d.key === a.droneKey)?.id || '—'}</strong>{' '}
                {alertLabels[a.type]}
                <span>{alertValue(a)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {['無人機 ID', '飛控類型', '異常類型', '目前模擬數值', '展示門檻', '發生時間'].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => {
                const drone = drones.find((d) => d.key === a.droneKey)
                return (
                  <tr key={a.key}>
                    <td className="mono">{drone?.id || '—'}</td>
                    <td>{drone?.controller ?? '—'}</td>
                    <td className="amber">{alertLabels[a.type]}</td>
                    <td>{alertValue(a)}</td>
                    <td>
                      {a.type === 'battery' ? '低於 ' : '超過 '}
                      {alertValue(a, true)}
                    </td>
                    <td>{dateText(a.since)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
