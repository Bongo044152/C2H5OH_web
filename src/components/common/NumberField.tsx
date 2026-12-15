import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { useProject } from '../../store/project'

interface Props {
  value: number | null
  label: string
  fieldKey: string
  precision?: number
  allowEmpty?: boolean
  validate?: (value: number) => string | undefined
  onChange: (value: number | null) => void
}
export function NumberField({
  value,
  label,
  fieldKey,
  precision,
  allowEmpty,
  validate,
  onChange,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const issue = useProject((s) => s.fieldIssues[fieldKey])
  const setIssue = useProject((s) => s.fieldIssue)
  useEffect(() => () => setIssue(fieldKey), [fieldKey, setIssue])
  const format =
    value === null ? '' : precision === undefined ? String(value) : value.toFixed(precision)
  function change(raw: string) {
    setDraft(raw)
    const text = raw.trim()
    const numeric = Number(text)
    let error: string | undefined
    if (!text && !allowEmpty) error = '此欄位必填。'
    if (
      text &&
      (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) || !Number.isFinite(numeric))
    )
      error = '請輸入有效數字。'
    if (text && !error) error = validate?.(numeric)
    setIssue(fieldKey, error)
    if (!error && (text ? numeric : null) !== value) onChange(text ? numeric : null)
  }
  return (
    <span className="number-field">
      <input
        data-number=""
        inputMode="decimal"
        aria-label={label}
        aria-invalid={!!issue}
        aria-describedby={issue ? 'issue-' + fieldKey : undefined}
        value={draft ?? format}
        placeholder="—"
        onFocus={(e) => {
          // 先顯示完整精度，再全選，讓鍵盤輸入可直接取代整個數值。
          const input = e.currentTarget
          flushSync(() => setDraft((d) => d ?? (value === null ? '' : String(value))))
          input.select()
        }}
        onChange={(e) => change(e.target.value)}
        onBlur={() => {
          if (!issue) setDraft(null)
        }}
      />
      {issue && (
        <span className="field-error" id={'issue-' + fieldKey}>
          {issue}
        </span>
      )}
    </span>
  )
}
