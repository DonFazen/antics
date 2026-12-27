import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { GeckoWallCling } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ height: 380 }}>
      <GeckoWallCling style={{ width: 360, maxWidth: '76%' }}>
        <DemoCard title="Terrace, room 4" style={{ width: '100%' }}>
          <p style={{ margin: '0 0 16px' }}>Checked in until Sunday. The lamp by the door stays on all night.</p>
          <DemoButton>Extend stay</DemoButton>
        </DemoCard>
      </GeckoWallCling>
    </DemoStage>
  )
}
