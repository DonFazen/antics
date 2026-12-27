import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ScatterReassembleHeading } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 110, textAlign: 'center' }}>
      <ScatterReassembleHeading
        as="h2"
        burstKey={n}
        style={{ fontSize: 'clamp(34px, 7vw, 54px)', fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1, maxWidth: 560 }}
      />
      <p style={{ margin: 0, color: 'var(--muted)', maxWidth: 380 }}>A studio for playful websites.</p>
      <DemoButton onClick={() => setN(n + 1)}>Knock it all down</DemoButton>
    </DemoStage>
  )
}
