import { DemoButton, DemoStage } from '../../demo-kit'
import { HoliBalloonToss } from './index'

const cell = { borderRadius: 16, background: 'var(--panel-2)', border: '1px solid var(--border)', padding: 18, boxSizing: 'border-box', minHeight: 190 } as const

export default function Demo() {
  return (
    <DemoStage style={{ padding: '26px 24px' }}>
      <HoliBalloonToss style={{ width: 580, maxWidth: '100%' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 14 }}>
          <div data-splat="" style={cell}>
            <div style={{ fontWeight: 700, fontSize: 20 }}>Rooftop colour party</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.5, margin: '8px 0 16px' }}>Music, thandai and far too much water.</div>
            <DemoButton>Save my spot</DemoButton>
          </div>
          <div data-splat="" style={{ ...cell, display: 'grid', placeContent: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: 40, fontWeight: 800 }}>14</div>
            <div style={{ color: 'var(--muted)', fontSize: 14 }}>March</div>
          </div>
        </div>
      </HoliBalloonToss>
    </DemoStage>
  )
}
