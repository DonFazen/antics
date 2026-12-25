import { DemoStage } from '../../demo-kit'
import { PeelStickerCard } from './index'

function Under() {
  return (
    <div
      style={{
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        // towards the lifted corner's side, so one pull across uncovers it
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingRight: 12,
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
  return (
    <DemoStage style={{ gap: 18 }}>
      <PeelStickerCard radius={16} under={<Under />}>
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
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Drag a corner across the sticker, then let go.</div>
    </DemoStage>
  )
}
