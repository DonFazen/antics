import { DemoCard, DemoStage } from '../../demo-kit'
import { JackOLanternCarver } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 40 }}>
      <JackOLanternCarver size={132}>
        <DemoCard title="Pumpkin patch">
          Draw on the pumpkin to carve it. Double-click for a fresh one and start again.
        </DemoCard>
      </JackOLanternCarver>
    </DemoStage>
  )
}
