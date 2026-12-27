import { DemoCard, DemoStage } from '../../demo-kit'
import { TangyuanRollBob } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 46 }}>
      <TangyuanRollBob style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Lantern night supper" style={{ width: '100%' }}>
          Family dinner on the fifteenth. Grandma is bringing the sesame filling; you roll.
        </DemoCard>
      </TangyuanRollBob>
    </DemoStage>
  )
}
