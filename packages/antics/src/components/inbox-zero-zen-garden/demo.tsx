import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { InboxZeroZenGarden } from './index'

export default function Demo() {
  const [mail, setMail] = useState(0)
  return (
    <DemoStage style={{ padding: 16 }}>
      <InboxZeroZenGarden
        pebbles={mail}
        style={{
          width: 560,
          maxWidth: '100%',
          height: 270,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            padding: '16px 22px',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontWeight: 600, color: 'var(--fg)' }}>Inbox zero</div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>
            {mail ? `${mail} new ${mail === 1 ? 'pebble' : 'pebbles'} in the garden.` : 'Nothing needs you right now.'}
          </div>
          <DemoButton onClick={() => setMail((n) => n + 1)}>New message</DemoButton>
        </div>
      </InboxZeroZenGarden>
    </DemoStage>
  )
}
