import { Link } from 'react-router-dom'
import { Radio } from 'lucide-react'
import { useProject } from '../../store/project'
import { useTelemetry } from '../../store/telemetry'
import { LinkBadge, Meter, roleText } from './Status'
import { SectionTitle } from '../common/UI'

export function FleetStatusTable({
  selected,
  onSelect,
}: {
  selected?: string
  onSelect?: (key: string) => void
}) {
  const drones = useProject((s) => s.config.drones)
  const settings = useProject((s) => s.config.settings)
  const { samples, leaderKey, links } = useTelemetry()
  return (
    <section className="panel">
      <SectionTitle icon={Radio} title={onSelect ? '全機狀態總覽' : '機群狀態'}>
        <span className="badge">{drones.length} 架</span>
      </SectionTitle>
      <div className="table-wrap">
        <table className="fleet-status">
          <thead>
            <tr>
              <th>無人機 ID</th>
              <th>飛控類型</th>
              <th>機群身分</th>
              <th>連線狀態</th>
              <th>電池電量</th>
            </tr>
          </thead>
          <tbody>
            {drones.map((d) => (
              <tr key={d.key} data-selected={selected === d.key}>
                <td>
                  {onSelect ? (
                    <button
                      className="text-button mono"
                      onClick={() => onSelect(d.key)}
                      aria-pressed={selected === d.key}
                    >
                      {d.id || '—'}
                    </button>
                  ) : (
                    <Link className="mono" to={'/monitor?drone=' + encodeURIComponent(d.key)}>
                      {d.id || '—'}
                    </Link>
                  )}
                </td>
                <td>{d.controller}</td>
                <td>
                  <span className={d.key === leaderKey ? 'cyan' : 'muted'}>
                    {roleText(d.key, leaderKey)}
                  </span>
                </td>
                <td>
                  <LinkBadge state={links[d.key]} />
                  {links[d.key] === 'offline' && <small className="stale">最後一筆模擬資料</small>}
                </td>
                <td>
                  <Meter
                    label={d.id + ' 電池電量'}
                    value={samples[d.key]?.battery}
                    warn={(samples[d.key]?.battery ?? 100) < settings.batteryMin}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
