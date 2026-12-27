import { DemoStage } from '../../demo-kit'
import { TideWashFooter } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 0, justifyContent: 'flex-end' }}>
      <div style={{ padding: '26px 24px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>Wish you were here</div>
        <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 4 }}>Rooms with a sea view, all summer long.</div>
      </div>
      <TideWashFooter style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '16px 24px', fontSize: 13, color: 'var(--muted)', background: 'var(--panel)' }}>
          <span>Saltmarsh Hotel</span>
          <span>Rooms · Tides · Contact</span>
        </div>
      </TideWashFooter>
    </DemoStage>
  )
}
