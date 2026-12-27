import { DemoButton, DemoStage } from '../../demo-kit'
import { SenkoHanabiHold } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', paddingTop: 56 }}>
      <SenkoHanabiHold>
        <DemoButton style={{ padding: '12px 26px', fontSize: 15 }}>Light one last sparkler</DemoButton>
      </SenkoHanabiHold>
    </DemoStage>
  )
}
