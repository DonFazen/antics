import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { CloverPatchHunt } from './index'

export default function Demo() {
  const [found, setFound] = useState(0)
  return (
    <DemoStage>
      <CloverPatchHunt onFind={() => setFound((n) => n + 1)} style={{ width: 380, maxWidth: '100%' }}>
        <DemoCard title="Lucky streak" style={{ width: '100%', paddingBottom: 56 }}>
          <div style={{ minHeight: 42 }}>
            {found
              ? `Four-leaf clovers found: ${found}. Another one is hiding.`
              : 'One of these clovers has four leaves. Brush through the patch and press it.'}
          </div>
        </DemoCard>
      </CloverPatchHunt>
    </DemoStage>
  )
}
