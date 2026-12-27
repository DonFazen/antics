import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { GiftWrapCard } from './index'

export default function Demo() {
  const [again, setAgain] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <GiftWrapCard resetKey={again} style={{ width: 380, maxWidth: '100%' }}>
        <div style={{ boxSizing: 'border-box', padding: 24, borderRadius: 14, background: 'linear-gradient(135deg,#1f6f63,#2b4a9b)', color: '#fff' }}>
          <div style={{ fontSize: 13, opacity: 0.8 }}>New for you</div>
          <div style={{ fontSize: 26, fontWeight: 750, margin: '6px 0 8px' }}>Shared albums</div>
          <p style={{ margin: '0 0 22px', lineHeight: 1.5, fontSize: 15 }}>Put the whole trip in one place and let everyone add their own photos.</p>
          <DemoButton onClick={() => setAgain(again + 1)} style={{ background: '#fff', color: '#1d3f6e' }}>
            Wrap it again
          </DemoButton>
        </div>
      </GiftWrapCard>
    </DemoStage>
  )
}
