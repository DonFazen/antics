import { DemoCard, DemoStage } from '../../demo-kit'
import { DeskCactusBloom } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 36 }}>
      <DeskCactusBloom style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Focus until 15:00" style={{ width: '100%' }}>
          Messages are held back. Only the plant may interrupt you.
        </DemoCard>
      </DeskCactusBloom>
    </DemoStage>
  )
}
