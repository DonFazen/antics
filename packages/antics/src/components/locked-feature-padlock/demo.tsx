import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { LockedFeaturePadlock } from './index'

export default function Demo() {
  const [unlocked, setUnlocked] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, gap: 64 }}>
      <LockedFeaturePadlock unlocked={unlocked} size={64} reason="Reports open once your team has 3 people." style={{ width: '100%', maxWidth: 400 }}>
        <DemoCard title="Weekly reports" style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'end', gap: 8, height: 92, margin: '10px 0' }}>
            {[42, 64, 50, 78, 60, 88, 72].map((v, i) => (
              <span key={i} style={{ flex: 1, height: `${v}%`, borderRadius: 5, background: i === 5 ? 'var(--accent)' : 'var(--border)' }} />
            ))}
          </div>
          <DemoButton style={{ width: '100%' }}>Open reports</DemoButton>
        </DemoCard>
      </LockedFeaturePadlock>
      <DemoButton onClick={() => setUnlocked(!unlocked)} style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}>
        {unlocked ? 'Lock it again' : 'Unlock it'}
      </DemoButton>
    </DemoStage>
  )
}
