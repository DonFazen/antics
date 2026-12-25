import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { TuhoArrowPot } from './index'

export default function Demo() {
  const [inPot, setInPot] = useState(1)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 56 }}>
      <TuhoArrowPot onScore={setInPot}>
        <DemoCard title="Family games, round two" style={{ width: 'min(360px, 78vw)' }}>
          <p style={{ margin: 0 }}>In the pot: {inPot} of 5. Pull back from the arrow and let go. A high, soft lob works best.</p>
        </DemoCard>
      </TuhoArrowPot>
    </DemoStage>
  )
}
