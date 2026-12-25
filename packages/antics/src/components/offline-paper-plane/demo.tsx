import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { OfflinePaperPlane } from './index'

export default function Demo() {
  const [online, setOnline] = useState(false)
  const [sent, setSent] = useState(false)
  const toggle = () => {
    setSent(false)
    setOnline((v) => !v)
  }
  return (
    <DemoStage style={{ justifyContent: 'flex-end', padding: '16px 16px 40px' }}>
      <OfflinePaperPlane online={online} onArrive={() => setSent(true)} style={{ width: 520, maxWidth: '100%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 12px 12px 16px',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--fg)',
            fontSize: 14,
          }}
        >
          <span
            aria-hidden="true"
            style={{ width: 8, height: 8, borderRadius: 8, flex: 'none', background: online ? '#4ade80' : '#f59e0b' }}
          />
          <span style={{ flex: 1, minWidth: 0 }}>
            {online ? (sent ? 'Back online. Your draft was sent.' : 'Back online. Sending your draft…') : 'You are offline. Your draft sends when you are back.'}
          </span>
          <DemoButton data-plane-target="" onClick={toggle} style={{ flex: 'none' }}>
            {online ? 'Go offline' : 'Reconnect'}
          </DemoButton>
        </div>
      </OfflinePaperPlane>
    </DemoStage>
  )
}
