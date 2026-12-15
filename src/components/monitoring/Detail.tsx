import { Activity, Battery, Cpu, Database, MapPin, SlidersHorizontal, Unplug } from 'lucide-react'
import { useProject } from '../../store/project'
import { useTelemetry } from '../../store/telemetry'
import type { Drone } from '../../types/project'
import { SectionTitle } from '../common/UI'
import { dateText, LinkBadge, Meter, roleText, valueText } from './Status'

function Readings({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="readings">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Detail({ drone, onSelect }: { drone: Drone; onSelect: (key: string) => void }) {
  const drones = useProject((s) => s.config.drones)
  const settings = useProject((s) => s.config.settings)
  const sample = useTelemetry((s) => s.samples[drone.key])
  const leader = useTelemetry((s) => s.leaderKey)
  const link = useTelemetry((s) => s.links[drone.key])
  const coord = (v: number | null | undefined) =>
    v == null ? '—' : v.toFixed(settings.precision) + ' m'
  return (
    <section id="drone-detail" className="panel">
      <SectionTitle icon={Activity} title="單機詳細資訊">
        <label className="actions small muted">
          查看無人機
          <select value={drone.key} onChange={(e) => onSelect(e.target.value)}>
            {drones.map((d) => (
              <option key={d.key} value={d.key}>
                {d.id || '—'}
              </option>
            ))}
          </select>
        </label>
      </SectionTitle>
      {link === 'offline' && (
        <p className="detail-banner amber">
          <Unplug size={17} />
          連線已逾時，以下數值為最後一筆模擬資料。
        </p>
      )}
      {!settings.simulation && (
        <p className="detail-banner">
          <Database size={17} />
          目前尚無資料來源
        </p>
      )}
      <div className="identity-strip">
        <span>
          無人機 ID <b className="mono">{drone.id || '—'}</b>
        </span>
        <span>
          飛控類型 <b>{drone.controller}</b>
        </span>
        <span>
          機群身分 <b>{roleText(drone.key, leader)}</b>
        </span>
        <span>
          連線狀態 <LinkBadge state={link} />
        </span>
      </div>
      <div className="metric-grid">
        {[
          {
            label: '電池電量',
            icon: Battery,
            value: sample?.battery,
            warn: (sample?.battery ?? 100) < settings.batteryMin,
          },
          {
            label: 'CPU 負載',
            icon: Cpu,
            value: sample?.cpu,
            warn: (sample?.cpu ?? 0) > settings.cpuMax,
          },
        ].map(({ label, icon: Icon, value, warn }) => (
          <div className="metric" key={label}>
            <h3>
              <Icon size={18} />
              {label}
            </h3>
            <strong className={'mono ' + (warn ? 'amber' : '')}>{valueText(value, '%')}</strong>
            <Meter value={value} label={label} warn={warn} />
          </div>
        ))}
      </div>
      <div className="grid-two reading-groups">
        <div>
          <h3>
            <MapPin size={16} />
            定位與姿態
          </h3>
          <Readings
            rows={[
              ['GPS 緯度', valueText(sample?.latitude, '°', 6)],
              ['GPS 經度', valueText(sample?.longitude, '°', 6)],
              ['GPS 定位品質', sample?.gpsQuality ?? '—'],
              [
                '本地座標 X / Y / Z',
                [coord(sample?.local.x), coord(sample?.local.y), coord(sample?.local.z)].join(
                  ' / ',
                ),
              ],
              [
                '姿態 Roll / Pitch / Yaw',
                [sample?.roll, sample?.pitch, sample?.yaw]
                  .map((v) => valueText(v, '°'))
                  .join(' / '),
              ],
            ]}
          />
        </div>
        <div>
          <h3>
            <SlidersHorizontal size={16} />
            遙測資訊
          </h3>
          <Readings
            rows={[
              ['速度', valueText(sample?.speed, ' m/s')],
              ['高度', valueText(sample?.altitude, ' m')],
              ['飛行模式', sample?.mode ?? '—'],
              ['通訊延遲', valueText(sample?.latency, ' ms')],
              ['最後資料更新時間', dateText(sample?.lastUpdate)],
            ]}
          />
        </div>
      </div>
    </section>
  )
}
