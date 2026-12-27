import { DemoStage } from '../../demo-kit'
import { FuFlipSticker } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 360, padding: 40 }}>
      <FuFlipSticker style={{ width: 520, maxWidth: '100%' }}>
        <div style={{ padding: '28px 26px', borderRadius: 18, background: 'var(--panel-2)', border: '1px solid var(--border)', minHeight: 220, boxSizing: 'border-box' }}>
          <div style={{ fontSize: 22, fontWeight: 700, maxWidth: '58%' }}>Doors open for the new year</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.6, marginTop: 10, maxWidth: '58%' }}>Reunion dinner tables can be booked until the eve.</div>
        </div>
      </FuFlipSticker>
    </DemoStage>
  )
}
