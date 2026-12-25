import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { StrikethroughPenStroke } from './index'

const TASKS = [
  { label: 'Water the plants', level: 'low' },
  { label: 'Reply to the landlord', level: 'medium' },
  { label: 'Book the dentist', level: 'medium' },
  { label: 'Finish the tax return', level: 'high' },
] as const

export default function Demo() {
  const [done, setDone] = useState([true, false, false, false])
  const set = (i: number, value: boolean) => setDone((d) => d.map((v, j) => (j === i ? value : v)))
  const left = done.filter((d) => !d).length

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '16px 20px',
          width: 340,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 8 }}>
          <span style={{ fontWeight: 600, flex: 1 }}>This week</span>
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>{left ? `${left} to go` : 'All done'}</span>
        </div>
        {TASKS.map((task, i) => (
          <label key={task.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '7px 0', fontSize: 16, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={done[i]}
              onChange={(e) => set(i, e.target.checked)}
              style={{ width: 17, height: 17, accentColor: 'var(--accent)' }}
            />
            <StrikethroughPenStroke
              checked={done[i]}
              onComplete={() => set(i, true)}
              intensity={task.level}
              style={{ color: done[i] ? 'var(--muted)' : 'var(--fg)', transition: 'color .3s' }}
            >
              {task.label}
            </StrikethroughPenStroke>
          </label>
        ))}
      </div>
      <DemoButton onClick={() => setDone(done.map(() => !done.every(Boolean)))}>{left ? 'Finish everything' : 'Start over'}</DemoButton>
    </DemoStage>
  )
}
