import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { RateLimitHotButton } from './index'

export default function Demo() {
  const [resetAt, setResetAt] = useState<number | undefined>(undefined)
  const [sent, setSent] = useState(0)
  return (
    <DemoStage>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          padding: '22px 28px',
          width: 380,
          maxWidth: '100%',
          boxSizing: 'border-box',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontWeight: 600, color: 'var(--fg)' }}>Too many requests</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', minHeight: 40 }}>
          {sent
            ? `Sent ${sent} ${sent === 1 ? 'time' : 'times'}. Press Simulate 429 to heat it up again.`
            : 'Your message is kept. You can send it again when the button cools.'}
        </div>
        <div style={{ paddingTop: 34 }}>
          <RateLimitHotButton retryAfter={12} resetAt={resetAt} onRetry={() => setSent((n) => n + 1)}>
            Send again
          </RateLimitHotButton>
        </div>
        <DemoButton
          onClick={() => {
            setSent(0)
            setResetAt(Date.now() + 12000)
          }}
          style={{ marginTop: 10, background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          Simulate 429
        </DemoButton>
      </div>
    </DemoStage>
  )
}
