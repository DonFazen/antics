import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { UnreadBadgePop } from './index'

const item = { padding: '13px 16px', borderRadius: 10, background: 'var(--panel-2)', fontSize: 15 } as const

export default function Demo() {
  const [n, setN] = useState(5)
  return (
    <DemoStage style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 34 }}>
      <nav style={{ width: 240, display: 'grid', gap: 7 }}>
        <UnreadBadgePop count={n} onPop={() => setN(0)}>
          <div style={{ ...item, fontWeight: 650 }}>Inbox</div>
        </UnreadBadgePop>
        {['Drafts', 'Sent', 'Archive', 'Settings'].map((label) => (
          <div key={label} style={{ ...item, color: 'var(--muted)' }}>
            {label}
          </div>
        ))}
      </nav>
      <div style={{ display: 'grid', gap: 10, width: 130 }}>
        <DemoButton onClick={() => setN(Math.max(0, n - 1))} disabled={!n} style={{ opacity: n ? 1 : 0.5 }}>
          Read one
        </DemoButton>
        <DemoButton onClick={() => setN(5)} style={{ background: 'var(--panel-2)', color: 'var(--fg)' }}>
          5 new
        </DemoButton>
      </div>
    </DemoStage>
  )
}
