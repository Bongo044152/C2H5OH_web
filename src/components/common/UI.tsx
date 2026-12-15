import type { ReactNode } from 'react'
import { CircleHelp, Radio, RadioTower, type LucideIcon } from 'lucide-react'

export function SectionTitle({
  icon: Icon,
  title,
  children,
}: {
  icon?: LucideIcon
  title: string
  children?: ReactNode
}) {
  return (
    <div className="section-title">
      <h2>
        {Icon && <Icon size={19} aria-hidden="true" />}
        {title}
      </h2>
      {children}
    </div>
  )
}
export function SourceBadge({ enabled = true }: { enabled?: boolean }) {
  const Icon = enabled ? Radio : RadioTower
  return (
    <span className={enabled ? 'badge source' : 'badge muted'}>
      <Icon size={15} />
      {enabled ? '本機模擬' : '尚無資料來源'}
    </span>
  )
}
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <CircleHelp size={20} />
      {children}
    </div>
  )
}
export function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="hint">
      <CircleHelp size={16} />
      <span>{children}</span>
    </div>
  )
}
