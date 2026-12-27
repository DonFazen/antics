import { useState } from 'react'
import { DEMO_PEOPLE, DemoStage } from '../../demo-kit'
import { PhotoLine } from './index'

export default function Demo() {
  const [who, setWho] = useState(-1)
  return (
    <DemoStage style={{ gap: 26 }}>
      <div style={{ fontSize: 14, color: 'var(--muted)' }}>{who < 0 ? 'The people behind this project' : `You clicked ${DEMO_PEOPLE[who].name}`}</div>
      <PhotoLine people={DEMO_PEOPLE.slice(0, 4)} onSelect={setWho} style={{ maxWidth: 640 }} />
    </DemoStage>
  )
}
