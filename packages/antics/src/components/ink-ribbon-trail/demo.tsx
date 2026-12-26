import { DemoButton } from '../../demo-kit'
import { InkRibbonTrail } from './index'

export default function Demo() {
  return (
    <InkRibbonTrail style={{ width: '100%' }}>
      <div style={{ minHeight: 380, boxSizing: 'border-box', padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', textAlign: 'center' }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fg)' }}>Letters, by hand</div>
          <div style={{ marginTop: 6, fontSize: 14, color: 'var(--muted)' }}>A six-week evening course in calligraphy.</div>
        </div>
        <DemoButton>Save my seat</DemoButton>
      </div>
    </InkRibbonTrail>
  )
}
