import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { StreakFlameGrow } from './index'

export default function Demo() {
  const [days, setDays] = useState(12)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 30, gap: 24 }}>
      <StreakFlameGrow days={days}>
        <div style={{ paddingLeft: 14, paddingBottom: 4 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{days}</div>
          <div style={{ color: 'var(--muted)', fontSize: 16, marginTop: 4 }}>day streak</div>
        </div>
      </StreakFlameGrow>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => setDays(days + 1)}>Add a day</DemoButton>
        <DemoButton onClick={() => setDays(1)} style={{ background: 'var(--panel-2)', color: 'var(--fg)' }}>
          Back to day 1
        </DemoButton>
      </div>
    </DemoStage>
  )
}
