import { useNavigate } from 'react-router-dom'
import { ClipboardList, Crown, Layers3, Link2, Unlink2 } from 'lucide-react'
import { Drone } from '../components/common/DroneIcon'
import { SectionTitle } from '../components/common/UI'
import { FormationStrip } from '../components/formations/FormationStrip'
import { FleetStatusTable } from '../components/monitoring/FleetStatusTable'
import { AlertList } from '../components/alerts/AlertList'
import { useProject, editProject } from '../store/project'
import { useTelemetry } from '../store/telemetry'

function Stats() {
  const drones = useProject((s) => s.config.drones)
  const enabled = useProject((s) => s.config.settings.simulation)
  const links = useTelemetry((s) => s.links)
  const states = Object.values(links)
  const stats = [
    { label: '無人機總數', value: drones.length, icon: Drone, color: 'cyan' },
    {
      label: '已連線',
      value: enabled ? states.filter((s) => s === 'online').length : '—',
      icon: Link2,
      color: 'green',
    },
    {
      label: '未連線',
      value: enabled ? states.filter((s) => s === 'offline').length : '—',
      icon: Unlink2,
      color: 'amber',
    },
  ]
  return (
    <div className="stats">
      {stats.map(({ label, value, icon: Icon, color }) => (
        <div className="panel stat" key={label}>
          <div>
            <span>{label}</span>
            <strong className="mono">
              {value}
              <small>架</small>
            </strong>
          </div>
          <Icon className={color} size={25} />
        </div>
      ))}
    </div>
  )
}
export function DashboardPage() {
  const p = useProject((s) => s.config)
  const leaderKey = useTelemetry((s) => s.leaderKey)
  const leader = p.drones.find((d) => d.key === leaderKey)
  const navigate = useNavigate()
  return (
    <div className="stack">
      <Stats />
      <div className="grid-two">
        <section className="panel">
          <SectionTitle icon={ClipboardList} title="任務資訊" />
          <label className="field">
            任務名稱
            <input
              value={p.mission}
              aria-invalid={!p.mission.trim()}
              onChange={(e) => editProject((d) => ({ ...d, mission: e.target.value }))}
            />
          </label>
          {!p.mission.trim() && <p className="field-error">請輸入任務名稱。</p>}
          <div className="leader-line">
            <Crown size={17} />
            <span>系統指定 Leader</span>
            <strong className="mono">{leader?.id || '尚未決定'}</strong>
            <span className="badge">模擬結果</span>
          </div>
        </section>
        <AlertList summary />
      </div>
      <section className="panel">
        <SectionTitle icon={Layers3} title="隊形總覽">
          <span className="badge">{p.formations.length} 組</span>
        </SectionTitle>
        <FormationStrip
          formations={p.formations}
          drones={p.drones}
          onSelect={(key) => navigate('/formations?formation=' + encodeURIComponent(key))}
        />
      </section>
      <FleetStatusTable />
    </div>
  )
}
