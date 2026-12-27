import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ButterflyButtonPerch } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 0 }}>
      <ButterflyButtonPerch style={{ width: 560, maxWidth: '100%' }}>
        <div style={{ padding: '70px 20px 50px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 }}>
          <div data-perch="" style={{ maxWidth: '100%' }}>
            <DemoCard title="Meadow Market" style={{ width: 340 }}>
              Seeds, bulbs and cut flowers, every Saturday from nine.
            </DemoCard>
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            <DemoButton style={{ padding: '12px 24px' }}>Get directions</DemoButton>
            <DemoButton style={{ padding: '12px 24px', background: 'var(--panel-2)', color: 'var(--fg)', border: '1px solid var(--border)' }}>Stalls</DemoButton>
          </div>
        </div>
      </ButterflyButtonPerch>
    </DemoStage>
  )
}
