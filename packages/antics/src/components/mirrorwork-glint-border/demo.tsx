import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { MirrorworkGlintBorder } from './index'

export default function Demo() {
  const [flipped, setFlipped] = useState<number | null>(null)
  return (
    <DemoStage>
      <MirrorworkGlintBorder pattern={4} onFlip={setFlipped} style={{ width: 320, maxWidth: '100%' }}>
        <DemoCard title="Garba night, 9 pm" style={{ width: '100%' }}>
          Bring your dandiya sticks. Entry is free before ten.
          <div style={{ marginTop: 10, color: 'var(--fg)' }}>
            {flipped === null ? 'Click a mirror to flip it.' : `${flipped} mirror${flipped === 1 ? '' : 's'} flipped`}
          </div>
        </DemoCard>
      </MirrorworkGlintBorder>
    </DemoStage>
  )
}
