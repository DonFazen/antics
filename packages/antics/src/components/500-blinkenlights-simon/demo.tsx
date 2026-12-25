import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { BlinkenlightsSimon500 } from './index'

export default function Demo() {
  const [healthy, setHealthy] = useState(false)
  const [tries, setTries] = useState(0)
  return (
    <DemoStage style={{ padding: 16 }}>
      <BlinkenlightsSimon500 healthy={healthy}>
        <div style={{ textAlign: 'center', maxWidth: 300 }}>
          <div style={{ fontWeight: 600, color: 'var(--fg)' }}>{healthy ? 'We are back' : '500 · Something broke'}</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 12px', minHeight: 20 }}>
            {healthy
              ? 'Thanks for waiting. Everything is running again.'
              : tries
                ? `Still down (tried ${tries} ${tries === 1 ? 'time' : 'times'}). Your work is safe.`
                : 'It is on our side, and your work is safe.'}
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <DemoButton onClick={() => setTries((n) => n + 1)} disabled={healthy} style={healthy ? { opacity: 0.5 } : undefined}>
              Try again
            </DemoButton>
            <DemoButton
              onClick={() => {
                setTries(0)
                setHealthy((v) => !v)
              }}
              style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
            >
              {healthy ? 'Simulate crash' : 'Simulate recovery'}
            </DemoButton>
          </div>
        </div>
      </BlinkenlightsSimon500>
    </DemoStage>
  )
}
