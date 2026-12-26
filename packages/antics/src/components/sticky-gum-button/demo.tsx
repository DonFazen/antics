import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { StickyGumButton } from './index'

export default function Demo() {
  const [far, setFar] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, overflow: 'hidden' }}>
      <StickyGumButton onSnap={setFar}>
        <DemoButton style={{ fontSize: 18, padding: '16px 34px', borderRadius: 14 }}>Subscribe</DemoButton>
      </StickyGumButton>
      <div style={{ color: 'var(--muted)', fontSize: 14 }}>{far ? `Stretched ${far} px before it snapped` : 'One short letter a month'}</div>
    </DemoStage>
  )
}
