import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { FloatBobWaterline } from './index'

export default function Demo() {
  const [picked, setPicked] = useState('')
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <FloatBobWaterline onPick={setPicked} style={{ width: 460, maxWidth: '100%' }}>
        <div style={{ height: 280, boxSizing: 'border-box', padding: 20, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 14, color: 'var(--fg)' }}>
          <div style={{ fontWeight: 600 }}>What are you into?</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>{picked ? `${picked} it is.` : 'Pick a topic, if you can catch it.'}</div>
        </div>
      </FloatBobWaterline>
    </DemoStage>
  )
}
