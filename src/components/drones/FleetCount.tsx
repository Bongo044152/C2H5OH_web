import { Minus, Plus } from 'lucide-react'
import { countFrom, DEMO_LIMIT } from '../../services/project'

export function FleetCount({ text, onChange }: { text: string; onChange: (v: string) => void }) {
  const value = countFrom(text)
  const invalid = text !== '' && value === null
  return (
    <div className="count-field">
      <label htmlFor="fleet-count">
        無人機數量 <span className="field-unit">（架）</span>
      </label>
      <div className={'counter' + (invalid ? ' invalid' : '')}>
        <button
          aria-label="減少一架"
          disabled={value === null || value <= 1}
          onClick={() => onChange(String(Math.max(1, (value ?? 1) - 1)))}
        >
          <Minus size={17} />
        </button>
        <input
          id="fleet-count"
          inputMode="numeric"
          autoComplete="off"
          placeholder="輸入數量"
          value={text}
          aria-invalid={invalid}
          aria-describedby="count-guidance"
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          aria-label="增加一架"
          disabled={value === DEMO_LIMIT}
          onClick={() => onChange(String(Math.min(DEMO_LIMIT, (value ?? 0) + 1)))}
        >
          <Plus size={17} />
        </button>
      </div>
      <span id="count-guidance" className={invalid ? 'field-error' : 'small muted'}>
        {invalid
          ? '請輸入 1 至 ' + DEMO_LIMIT + ' 的正整數。'
          : '前端原型支援 1 至 ' + DEMO_LIMIT + ' 架。'}
      </span>
    </div>
  )
}
