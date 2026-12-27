import { DemoCard, DemoStage } from '../../demo-kit'
import { PopperStringPull } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 390, paddingBottom: 84 }}>
      <PopperStringPull>
        <DemoCard title="You made it through the year" style={{ width: 280, minHeight: 104 }}>
          <span style={{ display: 'block', paddingLeft: 44 }}>214 commits, 31 releases, one very long Tuesday.</span>
        </DemoCard>
      </PopperStringPull>
    </DemoStage>
  )
}
