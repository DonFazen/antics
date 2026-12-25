import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { PointerChaserCritter } from './index'

export default function Demo() {
  return (
    // starts below the preview's Reset button, which would otherwise cover the sleeping critter
    <div style={{ width: '100%', paddingTop: 36 }}>
      <PointerChaserCritter>
        <DemoStage style={{ paddingTop: 12, minHeight: 280 }}>
          <DemoCard title="Somebody is asleep up there">
            Move the cursor around and it comes flying after you. Stop, creep up on it slowly and give it a poke.
          </DemoCard>
          <div style={{ display: 'flex', gap: 12 }}>
            <DemoButton>Still clickable</DemoButton>
            <DemoButton style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}>
              So is this
            </DemoButton>
          </div>
        </DemoStage>
      </PointerChaserCritter>
    </div>
  )
}
