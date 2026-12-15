import { Circle } from 'lucide-react'
import type { LinkState } from '../../types/monitoring'

export function LinkBadge({ state = 'unknown' }: { state?: LinkState }) {
  return (
    <span
      className={'badge ' + (state === 'online' ? 'green' : state === 'offline' ? 'red' : 'muted')}
    >
      <Circle size={7} fill="currentColor" />
      {state === 'online' ? '已連線' : state === 'offline' ? '未連線' : '尚無資料'}
    </span>
  )
}
export function roleText(key: string, leader: string | null) {
  return leader ? (key === leader ? 'Leader' : 'Follower') : '尚未決定'
}
export function valueText(value: number | null | undefined, unit = '', digits = 1) {
  return value == null ? '—' : String(Number(value.toFixed(digits))) + unit
}
export function Meter({
  value,
  label,
  warn = false,
}: {
  value?: number | null
  label: string
  warn?: boolean
}) {
  return (
    <div className="meter">
      <span
        className={'meter-rail' + (warn ? ' warn' : '')}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? undefined}
        aria-valuetext={valueText(value, '%')}
      >
        {value != null && <i style={{ width: value + '%' }} />}
      </span>
      <span className="mono">{valueText(value, '%')}</span>
    </div>
  )
}
export const dateText = (timestamp: number | null | undefined) =>
  timestamp == null ? '尚無資料' : new Date(timestamp).toLocaleString('zh-TW', { hour12: false })
