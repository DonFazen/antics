import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { FirstSaleBellRing } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 30, gap: 20 }}>
      <FirstSaleBellRing sales={n} style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard style={{ width: '100%' }}>
          Revenue today
          <div style={{ fontSize: 34, fontWeight: 750, color: 'var(--fg)', lineHeight: 1.25 }}>${n * 48}</div>
          {n ? `${n} sale${n > 1 ? 's' : ''}` : 'Waiting for the first sale'}
        </DemoCard>
      </FirstSaleBellRing>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => setN(n + 1)}>{n ? 'Another sale' : 'First sale'}</DemoButton>
        <DemoButton onClick={() => setN(0)} disabled={!n} style={{ background: 'var(--panel-2)', color: 'var(--fg)', opacity: n ? 1 : 0.5 }}>
          Start over
        </DemoButton>
      </div>
    </DemoStage>
  )
}
