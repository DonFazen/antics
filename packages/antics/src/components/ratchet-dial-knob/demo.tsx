import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { RatchetDialKnob } from './index'

const SAY = ['Off', 'Barely warm', 'Gentle', 'Cosy', 'Toasty', 'Hot', 'Properly hot', 'Pizza night', 'Kiln', 'Forge', 'Sun']

export default function Demo() {
  const [heat, setHeat] = useState(3)
  return (
    <DemoStage style={{ minHeight: 380, gap: 10, color: 'var(--fg)' }}>
      <RatchetDialKnob aria-label="Heat" value={heat} onChange={setHeat} valueText={(v) => `${v}, ${SAY[v] ?? ''}`} size={270} />
      <div style={{ fontSize: 16, fontWeight: 700 }}>{SAY[Math.min(10, Math.floor(heat))]}</div>
    </DemoStage>
  )
}
