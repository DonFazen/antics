import { useState } from 'react'
import { DEMO_PEOPLE, DemoStage } from '../../demo-kit'
import { CrowdWave } from './index'

export default function Demo() {
  const [who, setWho] = useState(-1)
  return (
    <DemoStage style={{ gap: 14 }}>
      <div style={{ fontSize: 14, color: 'var(--muted)' }}>{who < 0 ? 'The people behind this project' : `You clicked ${DEMO_PEOPLE[who].name}`}</div>
      <CrowdWave people={DEMO_PEOPLE} onSelect={setWho} board="Thank you, everyone!" style={{ maxWidth: 600 }} />
    </DemoStage>
  )
}
