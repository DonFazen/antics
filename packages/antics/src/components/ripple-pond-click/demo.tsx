import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { RipplePondClick } from './index'

export default function Demo() {
  const [stones, setStones] = useState(0)
  return (
    <RipplePondClick floats="[data-float]" style={{ width: '100%' }}>
      <DemoStage style={{ gap: 16, padding: 14, containerType: 'inline-size' }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
          <div data-float="">
            <DemoCard title="Lily pad" style={{ width: 'min(170px, 44cqw)' }}>
              Click the water near me.
            </DemoCard>
          </div>
          <div data-float="">
            <DemoCard title="Driftwood" style={{ width: 'min(170px, 44cqw)' }}>
              I bob when a ring arrives.
            </DemoCard>
          </div>
          <div data-float="">
            <DemoCard title="Buoy" style={{ width: 'min(170px, 44cqw)' }}>
              Click twice, waves cross.
            </DemoCard>
          </div>
        </div>
        <div data-float="" style={{ display: 'inline-flex' }}>
          <DemoButton onClick={() => setStones((n) => n + 1)}>
            {stones ? `Stones thrown: ${stones}` : 'Buttons still click'}
          </DemoButton>
        </div>
      </DemoStage>
    </RipplePondClick>
  )
}
