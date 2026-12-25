import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PraiseStickerSlap } from './index'

const card = {
  background: 'var(--panel)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  color: 'var(--fg)',
  padding: '12px 64px 12px 14px',
  display: 'flex',
  gap: 12,
  alignItems: 'center',
} as const

function Message({ initials, name, text }: { initials: string; name: string; text: string }) {
  return (
    <div style={card}>
      <span
        style={{
          width: 34,
          height: 34,
          flex: 'none',
          borderRadius: '50%',
          background: 'var(--panel-2)',
          display: 'grid',
          placeItems: 'center',
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        {initials}
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{name}</div>
        <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>{text}</div>
      </div>
    </div>
  )
}

export default function Demo() {
  const [praised, setPraised] = useState(false)

  return (
    <DemoStage style={{ gap: 26, paddingTop: 52 }}>
      <PraiseStickerSlap stuck label="Great work" giver="Sam" style={{ width: 380, maxWidth: '100%' }}>
        <Message initials="PK" name="Priya" text="Billing export is out to everyone." />
      </PraiseStickerSlap>
      <PraiseStickerSlap stuck={praised} label="Hero!" giver="you" color="#7fd4ff" ink="#06324a" intensity="high" style={{ width: 380, maxWidth: '100%' }}>
        <Message initials="JL" name="Jonas" text="Found the flaky test. It was the clock." />
      </PraiseStickerSlap>
      <DemoButton onClick={() => setPraised(!praised)}>{praised ? 'Take it back' : 'Give kudos'}</DemoButton>
    </DemoStage>
  )
}
