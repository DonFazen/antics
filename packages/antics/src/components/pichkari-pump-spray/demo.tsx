import { DemoButton, DemoStage } from '../../demo-kit'
import { PichkariPumpSpray } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ padding: '16px 24px 44px' }}>
      <PichkariPumpSpray style={{ width: 560, maxWidth: '100%' }}>
        <div data-wet="" style={{ padding: '26px 24px', borderRadius: 18, background: 'var(--panel-2)', border: '1px solid var(--border)', textAlign: 'center', minHeight: 196, boxSizing: 'border-box' }}>
          <div style={{ fontSize: 23, fontWeight: 700 }}>Come and get soaked</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, margin: '8px 0 20px' }}>Saturday, 10 am, on the lawn. Wear white.</div>
          <DemoButton>I am in</DemoButton>
        </div>
      </PichkariPumpSpray>
    </DemoStage>
  )
}
