import { DemoCard, DemoStage } from '../../demo-kit'
import { BlackCatLedgeWalk } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 30, minHeight: 376 }}>
      <BlackCatLedgeWalk ledges="[data-shelf]" size={1.45} style={{ width: 540, maxWidth: '100%' }}>
        <div data-shelf="" style={{ width: '58%' }}>
          <DemoCard title="Sunday market" style={{ width: '100%' }}>Click a top edge to put something there.</DemoCard>
        </div>
        <div data-shelf="" style={{ width: '62%', marginLeft: 'auto', marginTop: 48 }}>
          <DemoCard title="Pottery stall" style={{ width: '100%' }}>Fragile. Sort of.</DemoCard>
        </div>
      </BlackCatLedgeWalk>
    </DemoStage>
  )
}
