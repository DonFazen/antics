import { useState } from 'react'
import { DEMO_PEOPLE, DemoStage } from '../../demo-kit'
import { CapsuleMachine } from './index'

export default function Demo() {
  const [who, setWho] = useState(-1)
  return (
    <DemoStage style={{ gap: 4 }}>
      <div style={{ fontSize: 14, color: 'var(--muted)' }}>{who < 0 ? 'Twelve people made this. Who will you get?' : `You clicked ${DEMO_PEOPLE[who].name}`}</div>
      <CapsuleMachine people={DEMO_PEOPLE} onSelect={setWho}  />
    </DemoStage>
  )
}
