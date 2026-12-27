import { DemoCard, DemoStage } from '../../demo-kit'
import { SunflowerFollowCursor } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 36 }}>
      <SunflowerFollowCursor style={{ width: 460, maxWidth: '100%' }}>
        <DemoCard title="Field notes" style={{ width: '100%' }}>
          The late crop is up. Come and pick your own from ten until dusk.
        </DemoCard>
      </SunflowerFollowCursor>
    </DemoStage>
  )
}
