import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { KhomLoiRelease } from './index'

export default function Demo() {
  const [sent, setSent] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 28, gap: 10 }}>
      <KhomLoiRelease onRelease={() => setSent((n) => n + 1)}>
        <DemoButton style={{ minWidth: 200 }}>Hold to fill a lantern</DemoButton>
      </KhomLoiRelease>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>{sent ? `${sent} released` : 'Let go when it tugs.'}</div>
    </DemoStage>
  )
}
