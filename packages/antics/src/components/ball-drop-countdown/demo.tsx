import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { BallDropCountdown } from './index'

export default function Demo() {
  const [landed, setLanded] = useState(false)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 380, paddingBottom: 34 }}>
      <BallDropCountdown seconds={5} onLand={() => setLanded(true)}>
        <DemoCard title="Rooftop party" style={{ width: 290, textAlign: 'center' }}>
          {landed ? 'Happy new year! Drag the ball up to go again.' : 'Doors at nine. Drag the ball, or click it to rehearse.'}
        </DemoCard>
      </BallDropCountdown>
    </DemoStage>
  )
}
