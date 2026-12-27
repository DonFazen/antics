import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { GoldfishBowlCorner } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 30 }}>
      <GoldfishBowlCorner style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Out of office" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Pip is minding the desk until Monday.</span>
            <DemoButton>Leave a note</DemoButton>
          </div>
        </DemoCard>
      </GoldfishBowlCorner>
    </DemoStage>
  )
}
