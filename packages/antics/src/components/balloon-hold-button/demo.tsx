import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { BalloonHoldButton } from './index'

export default function Demo() {
  const [text, setText] = useState('14 old drafts are taking up space.')
  return (
    <DemoStage style={{ minHeight: 380, overflow: 'hidden', justifyContent: 'flex-start', gap: 0 }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--fg)' }}>Drafts</div>
      <div style={{ marginTop: 6, fontSize: 14, color: 'var(--muted)' }}>{text}</div>
      <BalloonHoldButton
        style={{ marginTop: 92 }}
        doneLabel="All gone"
        onConfirm={() => setText('Drafts cleared.')}
        onCancel={(p) => p > 0.1 && setText('Drafts kept.')}
      >
        Hold to clear
      </BalloonHoldButton>
    </DemoStage>
  )
}
