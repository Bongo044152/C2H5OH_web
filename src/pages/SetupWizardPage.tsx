import { useState } from 'react'
import { Check, ClipboardCheck, Cpu, Layers3, LockKeyhole, Save, ShieldAlert } from 'lucide-react'
import { Brand } from '../components/common/Brand'
import { Hint, SectionTitle, SourceBadge } from '../components/common/UI'
import { FleetCount } from '../components/drones/FleetCount'
import { FleetEditor } from '../components/drones/FleetEditor'
import { FormationEditor } from '../components/formations/FormationEditor'
import { FormationStrip } from '../components/formations/FormationStrip'
import { countFrom, fleetProblem, resizeFleet } from '../services/project'
import { useProject, editProject } from '../store/project'
import { clearWorkspace, saveWorkspace } from '../store/persistence'
import { confirmAction } from '../store/feedback'

const steps = ['無人機數量', '基本資料', '隊形設定', '任務確認']
function WizardHeader() {
  return (
    <header className="setup-header">
      <div className="setup-header-inner">
        <Brand />
        <span className="brand-divider" />
        <span className="platform-name">無人機群飛管理平台</span>
        <SourceBadge />
      </div>
    </header>
  )
}
export function DamagedPage() {
  const error = useProject((s) => s.storageError)
  return (
    <>
      <WizardHeader />
      <main className="recovery panel">
        <SectionTitle icon={ShieldAlert} title="無法載入本機設定" />
        <p>{error}</p>
        <p>原始資料仍保留在此瀏覽器。你可以重新嘗試載入，或清除本平台設定後重新初始化。</p>
        <div className="actions">
          <button onClick={() => location.reload()}>重新載入</button>
          <button
            className="danger"
            onClick={() =>
              confirmAction({
                title: '清除無法載入的設定？',
                detail: '將移除此瀏覽器中的 CleverOS 專案設定。',
                accept: '清除並重新設定',
                danger: true,
                onConfirm: clearWorkspace,
              })
            }
          >
            重設本機設定
          </button>
        </div>
      </main>
    </>
  )
}
export function SetupWizardPage() {
  const [step, setStep] = useState(0)
  const [count, setCount] = useState('')
  const p = useProject((s) => s.config)
  const issues = useProject((s) => s.fieldIssues)
  const value = countFrom(count)
  const problems = [
    value === null,
    !!fleetProblem(p),
    p.formations.some((f) => !f.name.trim()) || Object.keys(issues).length > 0,
    !p.mission.trim(),
  ]
  function go(next: number) {
    setStep(next)
    window.scrollTo({ top: 0 })
  }
  function next() {
    if (problems[step]) return
    if (step === 3) {
      saveWorkspace()
      return
    }
    if (step !== 0 || value === null) {
      go(step + 1)
      return
    }
    const run = () => {
      editProject((draft) => resizeFleet(draft, value))
      go(1)
    }
    if (value < p.drones.length)
      confirmAction({
        title: '減少無人機數量？',
        detail: '將移除清單尾端的無人機及其所有隊形座標。',
        accept: '確認減少',
        danger: true,
        onConfirm: run,
      })
    else run()
  }
  return (
    <div className="setup-page">
      <WizardHeader />
      <main className={step === 0 ? 'wizard-main wizard-main-count' : 'wizard-main'}>
        <div className="wizard-intro">
          <div>
            <h1>初始化設定精靈</h1>
            <p>建立機群、設定隊形與任務，開始使用 CleverOS 工作區。</p>
          </div>
          <div className="progress-readout">
            <span>設定步驟</span>
            <strong className="mono">
              0{step + 1}
              <small> / 04</small>
            </strong>
          </div>
        </div>
        <nav className="steps" aria-label="初始化步驟">
          {steps.map((title, i) => (
            <button
              key={title}
              className={'step ' + (i === step ? 'current' : i < step ? 'done' : '')}
              disabled={i >= step}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => go(i)}
            >
              <span className="step-num mono">
                {i < step ? <Check size={17} /> : '0' + (i + 1)}
              </span>
              <span className="step-copy">
                <strong>{title}</strong>
                <small>{i < step ? '已完成' : i === step ? '設定中' : '待設定'}</small>
              </span>
            </button>
          ))}
        </nav>
        <div className="wizard-card">
          {step === 0 && (
            <section className="first-step">
              <h2>設定無人機數量</h2>
              <p>輸入本次任務的架數，完成後仍可在「無人機管理」調整。</p>
              <FleetCount
                text={count}
                onChange={(v) => {
                  setCount(v)
                  useProject.setState({ dirty: true })
                }}
              />
            </section>
          )}
          {step === 1 && (
            <div className="wizard-inner">
              <FleetEditor />
            </div>
          )}
          {step === 2 && (
            <div className="wizard-inner">
              <FormationEditor />
            </div>
          )}
          {step === 3 && (
            <div className="wizard-inner stack">
              <section className="panel">
                <SectionTitle icon={ClipboardCheck} title="任務名稱與確認" />
                <label className="field">
                  任務名稱
                  <input
                    value={p.mission}
                    placeholder="輸入任務名稱"
                    onChange={(e) => editProject((d) => ({ ...d, mission: e.target.value }))}
                  />
                </label>
              </section>
              <div className="grid-two">
                <section className="panel">
                  <SectionTitle icon={Cpu} title="機群資料">
                    <span className="badge">{p.drones.length} 架</span>
                  </SectionTitle>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>無人機 ID</th>
                          <th>飛控類型</th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.drones.map((d) => (
                          <tr key={d.key}>
                            <td className="mono">{d.id}</td>
                            <td>{d.controller}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="panel">
                  <SectionTitle icon={Layers3} title="隊形摘要" />
                  <FormationStrip formations={p.formations} drones={p.drones} />
                  <Hint>Leader 由系統決定，平台將顯示模擬來源提供的結果。</Hint>
                </section>
              </div>
            </div>
          )}
          <footer className="wizard-controls">
            {step > 0 && (
              <button className="ghost" onClick={() => go(step - 1)}>
                上一步
              </button>
            )}
            <button className="primary wizard-next" disabled={problems[step]} onClick={next}>
              {step === 3 && <Save size={16} />} {step === 3 ? '完成設定並儲存' : '下一步'}
            </button>
          </footer>
        </div>
        <div className="local-note">
          <LockKeyhole size={15} />
          完成設定時才會儲存至此瀏覽器。
        </div>
      </main>
    </div>
  )
}
