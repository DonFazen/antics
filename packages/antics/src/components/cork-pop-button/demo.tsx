import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CorkPopButton } from './index'

export default function Demo() {
  const [pops, setPops] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 44, gap: 22 }}>
      <CorkPopButton onPop={() => setPops((n) => n + 1)}>
        <DemoButton style={{ padding: '12px 26px', fontSize: 15 }}>Happy New Year</DemoButton>
      </CorkPopButton>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>
        {pops ? `${pops} cork${pops > 1 ? 's' : ''} popped` : 'Hold the button, then let go'}
      </div>
    </DemoStage>
  )
}
