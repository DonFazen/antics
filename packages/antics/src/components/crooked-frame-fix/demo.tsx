import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { CrookedFrameFix } from './index'

export default function Demo() {
  const [fixed, setFixed] = useState(0)
  const [liked, setLiked] = useState(false)
  return (
    <DemoStage style={{ paddingTop: 56 }}>
      <CrookedFrameFix slipAfter={6} onLevel={() => setFixed((n) => n + 1)}>
        <DemoCard title="Quarterly report" style={{ width: 280 }}>
          Something about this card looks a little off. Grab a bottom corner and put it right.
          <div style={{ marginTop: 12 }}>
            <DemoButton onClick={() => setLiked((v) => !v)}>{liked ? 'Liked' : 'Like'}</DemoButton>
          </div>
        </DemoCard>
      </CrookedFrameFix>
      <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 8 }}>
        {fixed ? `Straightened ${fixed} time${fixed > 1 ? 's' : ''}. It will not stay that way.` : 'Drag a corner to level it'}
      </div>
    </DemoStage>
  )
}
