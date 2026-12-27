import { DemoCard, DemoStage } from '../../demo-kit'
import { UmbrellaCursorShelter } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 48 }}>
      <UmbrellaCursorShelter style={{ width: 460, maxWidth: '100%' }}>
        <DemoCard title="Tonight's picnic" style={{ width: '100%' }}>
          <div style={{ minHeight: 84 }}>Six o'clock by the old bridge. Bring a blanket, and maybe something for the rain.</div>
        </DemoCard>
      </UmbrellaCursorShelter>
    </DemoStage>
  )
}
