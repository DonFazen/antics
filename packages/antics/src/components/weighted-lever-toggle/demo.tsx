import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { WeightedLeverToggle } from './index'

export default function Demo() {
  const [on, setOn] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, gap: 20 }}>
      <WeightedLeverToggle checked={on} onChange={setOn} size={230} aria-label="Greenhouse lights" />
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 19, fontWeight: 700, color: 'var(--fg)' }}>Greenhouse lights</div>
        <div style={{ marginTop: 4, fontSize: 14, color: 'var(--muted)' }}>{on ? 'On. The tomatoes say thanks.' : 'Off until sunrise'}</div>
      </div>
    </DemoStage>
  )
}
