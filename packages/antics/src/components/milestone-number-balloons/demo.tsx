import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { MilestoneNumberBalloons } from './index'

const STEPS = ['1000', '2500', '5K', '10K']

export default function Demo() {
  const [i, setI] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 26, gap: 18 }}>
      <MilestoneNumberBalloons value={STEPS[i]} style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard style={{ width: '100%', textAlign: 'center' }}>
          <span style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 17 }}>{STEPS[i]} readers</span>
          <br />
          Your newsletter hit a milestone
        </DemoCard>
      </MilestoneNumberBalloons>
      <DemoButton onClick={() => setI((i + 1) % STEPS.length)}>Next milestone</DemoButton>
    </DemoStage>
  )
}
