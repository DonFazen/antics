import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { ShyGhostPeek } from './index'

export default function Demo() {
  const [boos, setBoos] = useState(0)
  return (
    <DemoStage>
      <ShyGhostPeek count={3} onBoo={() => setBoos((n) => n + 1)}>
        <DemoCard title="Nothing to see here">
          <div style={{ minHeight: 42 }}>
            {boos
              ? `Booed ${boos} time${boos > 1 ? 's' : ''}. Move, then hold still for another.`
              : 'Rest the cursor anywhere nearby and hold it still. Do not look behind this card.'}
          </div>
        </DemoCard>
      </ShyGhostPeek>
    </DemoStage>
  )
}
