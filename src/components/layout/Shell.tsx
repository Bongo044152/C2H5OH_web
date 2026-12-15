import { useLayoutEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Check, Circle, PanelLeftClose, PanelLeftOpen, Save } from 'lucide-react'
import { Brand } from '../common/Brand'
import { SourceBadge } from '../common/UI'
import { navigation } from './navigation'

export function Shell({
  dirty,
  enabled,
  onSave,
}: {
  dirty: boolean
  enabled: boolean
  onSave: () => void
}) {
  const [collapsed, setCollapsed] = useState(false)
  const path = useLocation().pathname
  const page = navigation.find((item) => item.path === path) ?? navigation[0]
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 })
  }, [path])
  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '')}>
      <aside className="sidebar">
        <div className="side-brand">
          <Brand compact={collapsed} />
        </div>
        <nav aria-label="主要導覽">
          {navigation.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end title={label} aria-label={label}>
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button
          className="collapse-toggle"
          aria-label={collapsed ? '展開側欄' : '收合側欄'}
          title={collapsed ? '展開側欄' : '收合側欄'}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          <span>收合側欄</span>
        </button>
      </aside>
      <div className="work-area">
        <header className="workbar">
          <span className="work-platform">無人機群飛管理平台</span>
          <SourceBadge enabled={enabled} />
          <div className="save-area">
            <span className={'save-state ' + (dirty ? 'amber' : '')}>
              {dirty ? <Circle size={10} fill="currentColor" /> : <Check size={15} />}
              {dirty ? '尚未儲存' : '已儲存'}
            </span>
            <button className="primary" onClick={onSave}>
              <Save size={16} />
              儲存設定
            </button>
          </div>
        </header>
        <main className="work-main">
          <div className="page-heading">
            <h1>{page.label}</h1>
            <p>{page.description}</p>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
