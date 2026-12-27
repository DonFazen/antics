import { DemoStage } from '../../demo-kit'
import { DrumPadButtons } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <DrumPadButtons style={{ width: 440, maxWidth: '100%', boxSizing: 'border-box' }} />
    </DemoStage>
  )
}
