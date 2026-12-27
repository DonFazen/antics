import { DemoStage } from '../../demo-kit'
import { AkashKandilSwing } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 360 }}>
      <AkashKandilSwing style={{ width: 420, maxWidth: 'calc(100% - 96px)', marginRight: 40 }}>
        <div style={{ minHeight: 230, padding: 24, boxSizing: 'border-box', borderRadius: 18, background: 'var(--panel)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 20, fontWeight: 700, maxWidth: '70%' }}>Open house, Friday</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.6, marginTop: 8, maxWidth: '62%' }}>Sweets, tea and lanterns from six. Bring the neighbours.</div>
        </div>
      </AkashKandilSwing>
    </DemoStage>
  )
}
