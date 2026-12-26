import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PeelStickerCard } from './index'

function Under() {
  return (
    <div
      style={{
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        background: 'repeating-linear-gradient(45deg, #1b2030 0 10px, #161a27 10px 20px)',
        border: '1px dashed #3a4258',
        borderRadius: 16,
        color: '#e8ecf3',
      }}
    >
      <span style={{ fontSize: 12, color: '#9aa4b8', letterSpacing: '.08em' }}>YOU FOUND IT</span>
      <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: '.06em', fontFamily: 'ui-monospace, monospace' }}>ANTICS-20</span>
      <span style={{ fontSize: 12, color: '#9aa4b8' }}>20% off anything silly</span>
    </div>
  )
}

export default function Demo() {
  const [n, setN] = useState(0)
  const [off, setOff] = useState(false)
  return (
    <DemoStage style={{ gap: 18 }}>
      <PeelStickerCard key={n} radius={16} under={<Under />} onPeel={() => setOff(true)}>
        <div
          style={{
            width: 290,
            height: 170,
            boxSizing: 'border-box',
            padding: 20,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #ff6f61, #ff9f5a 55%, #ffd166)',
            color: '#2a1305',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.12em' }}>MYSTERY DEAL</div>
          <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1 }}>Peel me</div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>There is something stuck under here.</div>
        </div>
      </PeelStickerCard>
      <div style={{ height: 38, display: 'grid', placeItems: 'center', color: 'var(--muted)', fontSize: 13 }}>
        {off ? <DemoButton onClick={() => (setN(n + 1), setOff(false))}>New sticker</DemoButton> : 'Drag a corner right across to peel it off.'}
      </div>
    </DemoStage>
  )
}
