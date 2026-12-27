import { DemoCard, DemoStage } from '../../demo-kit'
import { CatherineWheelSpin } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 370 }}>
      <CatherineWheelSpin size={92} style={{ width: 300, maxWidth: '80%' }}>
        <DemoCard title="Bonfire on the green" style={{ width: '100%', padding: '22px 60px 22px 20px' }}>
          Gates open at six. Bring a scarf, a torch and someone who likes toffee apples.
        </DemoCard>
      </CatherineWheelSpin>
    </DemoStage>
  )
}
