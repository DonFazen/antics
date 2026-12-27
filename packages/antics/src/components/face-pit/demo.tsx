import { useState } from 'react'
import { DEMO_PEOPLE, DemoStage } from '../../demo-kit'
import { FacePit } from './index'

export default function Demo() {
  const [who, setWho] = useState(-1)
  return (
    <DemoStage style={{ gap: 14 }}>
      <div style={{ fontSize: 14, color: 'var(--muted)' }}>{who < 0 ? 'The people behind this project' : `You clicked ${DEMO_PEOPLE[who].name}`}</div>
      <FacePit people={DEMO_PEOPLE} onSelect={setWho} style={{ maxWidth: 620, border: '1px solid var(--border)', borderRadius: 16, background: 'var(--panel-2)' }} />
    </DemoStage>
  )
}
