import { useState } from 'react'
import { Activity, BellRing, Database, HardDrive, Ruler, RotateCcw, Trash2 } from 'lucide-react'
import { NumberField } from '../components/common/NumberField'
import { Hint, SectionTitle } from '../components/common/UI'
import { defaultSettings } from '../services/project'
import { useProject, editProject } from '../store/project'
import { clearWorkspace } from '../store/persistence'
import { confirmAction, notify } from '../store/feedback'
import type { Settings } from '../types/project'

const thresholds = [
  { key: 'batteryMin', label: '電池電量門檻（%）', hint: '讀值低於門檻時警告。' },
  { key: 'cpuMax', label: 'CPU 負載門檻（%）', hint: '讀值高於門檻時警告。' },
  { key: 'timeout', label: '模擬連線逾時（秒）', hint: '最後更新距今超過門檻時警告。' },
] as const
export function SettingsPage() {
  const settings = useProject((s) => s.config.settings)
  const [revision, setRevision] = useState(0)
  function update(changes: Partial<Settings>) {
    editProject((p) => ({ ...p, settings: { ...p.settings, ...changes } }))
  }
  function restore() {
    confirmAction({
      title: '恢復預設系統設定？',
      detail: '警告門檻、座標精度與模擬模式會回到預設值，機群、隊形與任務資料會保留。',
      accept: '恢復預設',
      onConfirm: () => {
        update(defaultSettings)
        setRevision((v) => v + 1)
        notify('已恢復預設系統設定')
      },
    })
  }
  return (
    <div className="stack">
      <section className="panel">
        <SectionTitle icon={BellRing} title="警告門檻" />
        <div className="thresholds" key={revision}>
          {thresholds.map(({ key, label, hint }) => (
            <label className="field" key={key}>
              {label}
              <NumberField
                label={label}
                fieldKey={'setting-' + key}
                value={settings[key]}
                validate={(v) =>
                  key === 'timeout'
                    ? v > 0
                      ? undefined
                      : '逾時秒數必須大於 0。'
                    : v >= 0 && v <= 100
                      ? undefined
                      : '百分比須介於 0 至 100。'
                }
                onChange={(v) => {
                  if (v !== null) update({ [key]: v })
                }}
              />
              <small>{hint}</small>
            </label>
          ))}
        </div>
        <Hint>上述門檻僅供前端模擬展示。</Hint>
      </section>
      <div className="grid-two">
        <section className="panel">
          <SectionTitle icon={Ruler} title="座標顯示精度" />
          <label className="field">
            小數位數
            <select
              value={settings.precision}
              onChange={(e) => update({ precision: Number(e.target.value) })}
            >
              {Array.from({ length: 7 }, (_, i) => (
                <option key={i} value={i}>
                  {i} 位小數
                </option>
              ))}
            </select>
          </label>
          <p className="small table-note">編輯時顯示完整數值，原始座標會保留。</p>
        </section>
        <section className="panel">
          <SectionTitle icon={Activity} title="模擬資料模式" />
          <div className="toggle-row">
            <div>
              <strong>{settings.simulation ? '本機模擬已開啟' : '目前尚無資料來源'}</strong>
              <p className="small">控制模擬更新及異常通知。</p>
            </div>
            <button
              className="switch"
              role="switch"
              aria-label="模擬資料模式"
              aria-checked={settings.simulation}
              onClick={() => update({ simulation: !settings.simulation })}
            >
              <i />
            </button>
          </div>
        </section>
      </div>
      <section className="panel">
        <SectionTitle icon={HardDrive} title="本機資料管理" />
        <div className="setting-row">
          <div>
            <h3>
              <RotateCcw size={16} />
              恢復預設設定
            </h3>
            <p>恢復警告門檻、顯示精度與模擬模式。</p>
          </div>
          <button onClick={restore}>恢復預設設定</button>
        </div>
        <div className="setting-row">
          <div>
            <h3>
              <Database size={16} />
              清除網站本地資料
            </h3>
            <p>移除本平台已儲存的設定，重新進入初始化精靈。</p>
          </div>
          <button
            className="danger"
            onClick={() =>
              confirmAction({
                title: '清除網站本地資料？',
                detail: '本瀏覽器的 CleverOS 任務、無人機、隊形與設定都會移除，此動作無法復原。',
                accept: '確認清除',
                danger: true,
                onConfirm: clearWorkspace,
              })
            }
          >
            <Trash2 size={15} />
            清除網站本地資料
          </button>
        </div>
      </section>
    </div>
  )
}
