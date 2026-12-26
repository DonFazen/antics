import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { FirstProjectRibbonCut } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  const [open, setOpen] = useState(false)
  return (
    <DemoStage>
      <FirstProjectRibbonCut resetKey={n} onCut={() => setOpen(true)} style={{ width: 380, maxWidth: '88%' }}>
        <DemoCard title="Harbour Notes" style={{ width: '100%', minHeight: 180 }}>
          Your first project is ready.
        </DemoCard>
      </FirstProjectRibbonCut>
      <DemoButton
        disabled={!open}
        onClick={() => {
          setOpen(false)
          setN(n + 1)
        }}
        style={{ opacity: open ? 1 : 0.45 }}
      >
        Tie a new ribbon
      </DemoButton>
    </DemoStage>
  )
}
