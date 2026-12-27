import { DemoCard, DemoStage } from '../../demo-kit'
import { MooncakeMoldPress } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingTop: 0, paddingBottom: 24 }}>
      <MooncakeMoldPress style={{ width: 420, maxWidth: '100%', marginTop: 236 }}>
        <DemoCard title="Mooncake workshop" style={{ width: '100%' }}>
          Six stamps, one oven, plenty of tea. Saturday from two.
        </DemoCard>
      </MooncakeMoldPress>
    </DemoStage>
  )
}
