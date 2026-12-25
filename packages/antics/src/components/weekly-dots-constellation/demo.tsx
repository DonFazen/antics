import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { WeeklyDotsConstellation } from './index'

export default function Demo() {
  const [done, setDone] = useState(6)
  const days = Array.from({ length: 7 }, (_, i) => i < done)

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '16px 18px 14px',
          width: 360,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
          <span>This week</span>
          <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 13 }}>{done === 7 ? 'Perfect week' : `${done} of 7 days`}</span>
        </div>
        <WeeklyDotsConstellation days={days} style={{ marginTop: 6 }} />
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton aria-disabled={done === 7} style={{ opacity: done === 7 ? 0.5 : 1 }} onClick={() => setDone(Math.min(7, done + 1))}>
          Check in today
        </DemoButton>
        <DemoButton style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }} onClick={() => setDone(3)}>
          New week
        </DemoButton>
      </div>
    </DemoStage>
  )
}
