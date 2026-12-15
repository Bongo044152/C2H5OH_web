import { useEffect, useRef } from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { useFeedback } from '../../store/feedback'
import { AlertToasts } from '../alerts/AlertToasts'

export function FeedbackLayer() {
  const { messages, dialog, close, dismiss } = useFeedback()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (dialog && !ref.current?.open) ref.current?.showModal()
    else if (!dialog && ref.current?.open) ref.current.close()
  }, [dialog])
  const action = messages.find((m) => m.key === 'action')
  useEffect(() => {
    if (action?.kind !== 'success') return
    const timer = window.setTimeout(() => dismiss('action'), 4500)
    return () => window.clearTimeout(timer)
  }, [action, dismiss])
  return (
    <>
      <aside className="notifications" aria-label="通知" aria-live="polite">
        {messages.map((m) => (
          <div key={m.key} className={'toast ' + m.kind}>
            {m.kind === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
            <div>
              <strong>{m.title}</strong>
              {m.detail && <p>{m.detail}</p>}
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={'關閉通知 ' + m.title}
              onClick={() => dismiss(m.key)}
            >
              <X size={16} />
            </button>
          </div>
        ))}
        <AlertToasts />
      </aside>
      <dialog
        ref={ref}
        aria-labelledby="dialog-title"
        aria-describedby="dialog-detail"
        onCancel={close}
      >
        {dialog && (
          <>
            <h2 id="dialog-title">{dialog.title}</h2>
            <p id="dialog-detail">{dialog.detail}</p>
            <div className="actions right">
              <button autoFocus onClick={close}>
                取消
              </button>
              <button
                className={dialog.danger ? 'danger' : 'primary'}
                onClick={() => {
                  close()
                  dialog.onConfirm()
                }}
              >
                {dialog.accept}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
