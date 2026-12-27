import { DemoButton, DemoStage } from '../../demo-kit'
import { YoyoBalloonBob } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', paddingTop: 64 }}>
      <YoyoBalloonBob>
        <DemoButton style={{ padding: '12px 26px', fontSize: 15 }}>Book festival tickets</DemoButton>
      </YoyoBalloonBob>
    </DemoStage>
  )
}
