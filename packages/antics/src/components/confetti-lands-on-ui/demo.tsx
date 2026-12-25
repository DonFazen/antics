import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ConfettiLandsOnUi } from './index'

const TASKS = [
  { label: 'Reply to Sam', size: 'low' },
  { label: 'Fix the login bug', size: 'medium' },
  { label: 'Ship version 2.0', size: 'high' },
] as const

export default function Demo() {
  const [done, setDone] = useState([false, false, false])
  const [win, setWin] = useState({ n: 0, origin: '', size: 'medium' as 'low' | 'medium' | 'high' })

  const fire = (origin: string, size: 'low' | 'medium' | 'high') => setWin((w) => ({ n: w.n + 1, origin, size }))

  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 40 }}>
      <ConfettiLandsOnUi
        trigger={win.n}
        origin={win.origin}
        intensity={win.size}
        surfaces="[data-land]"
        style={{ width: 340, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <div
          data-land=""
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--fg)',
            padding: '14px 16px',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Today</div>
          {TASKS.map((task, i) => (
            <label key={task.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                data-task={i}
                checked={done[i]}
                onChange={(e) => {
                  setDone(done.map((d, j) => (j === i ? e.target.checked : d)))
                  if (e.target.checked) fire(`[data-task="${i}"]`, task.size)
                }}
                style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
              />
              <span style={{ flex: 1, color: done[i] ? 'var(--muted)' : 'var(--fg)' }}>{task.label}</span>
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>{task.size === 'low' ? 'small' : task.size === 'medium' ? 'medium' : 'big'}</span>
            </label>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <DemoButton data-land="" data-go="" style={{ flex: 1 }} onClick={() => fire('[data-go]', 'medium')}>
            Celebrate
          </DemoButton>
          <DemoButton
            data-land=""
            style={{ flex: 1, background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
            onClick={() => setDone([false, false, false])}
          >
            Untick all
          </DemoButton>
        </div>
      </ConfettiLandsOnUi>
    </DemoStage>
  )
}
