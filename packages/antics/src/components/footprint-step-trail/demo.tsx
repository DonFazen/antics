import { DemoButton } from '../../demo-kit'
import { FootprintStepTrail } from './index'

export default function Demo() {
  return (
    <FootprintStepTrail style={{ width: '100%' }}>
      <div style={{ minHeight: 380, boxSizing: 'border-box', padding: 26, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fg)' }}>Coastal path, day two</div>
          <div style={{ marginTop: 6, fontSize: 14, color: 'var(--muted)' }}>11 km of sand, one lighthouse, two good cafés.</div>
        </div>
        <DemoButton>Plan the walk</DemoButton>
      </div>
    </FootprintStepTrail>
  )
}
