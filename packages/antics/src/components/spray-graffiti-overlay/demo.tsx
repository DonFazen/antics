import { DemoButton, DemoStage } from '../../demo-kit'
import { SprayGraffitiOverlay } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: '26px 24px 20px' }}>
      <SprayGraffitiOverlay style={{ width: 440, maxWidth: '100%' }}>
        <div style={{ padding: 22, borderRadius: 'var(--radius)', background: 'var(--panel-2)', border: '1px solid var(--border)', color: 'var(--fg)' }}>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>Team plan</div>
          <div style={{ fontSize: 34, fontWeight: 800, margin: '4px 0 8px' }}>$24 a month</div>
          <p style={{ margin: '0 0 16px', color: 'var(--muted)', fontSize: 14, lineHeight: 1.55 }}>Ten seats, shared folders and a very sensible, very clean interface.</p>
          <DemoButton>Start free trial</DemoButton>
        </div>
      </SprayGraffitiOverlay>
    </DemoStage>
  )
}
