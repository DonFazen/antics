import { DemoStage } from '../../demo-kit'
import { MeltingLetterDrip } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, textAlign: 'center' }}>
      <div style={{ color: 'var(--muted)', fontSize: 14 }}>Ember Hot Sauce, batch no. 9</div>
      <MeltingLetterDrip style={{ fontSize: 'clamp(38px, 8vw, 68px)', fontWeight: 900, letterSpacing: '-.02em', lineHeight: 1.1, marginBottom: 70 }} />
    </DemoStage>
  )
}
