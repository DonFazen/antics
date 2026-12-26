import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PlungerLaunchButton } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  const [power, setPower] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', padding: '20px 24px 26px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 24, top: 22 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--fg)' }}>Release 2.4</div>
        <div style={{ marginTop: 4, fontSize: 14, color: 'var(--muted)' }}>{n ? `Launched ${n}×, ${Math.round(power * 100)}% power` : 'Ready on the pad'}</div>
      </div>
      <PlungerLaunchButton onLaunch={setPower}>
        <DemoButton onClick={() => setN((v) => v + 1)} style={{ display: 'block', fontSize: 17, padding: '14px 40px', borderRadius: 13 }}>
          Launch
        </DemoButton>
      </PlungerLaunchButton>
    </DemoStage>
  )
}
