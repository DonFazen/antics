import { DemoStage } from '../../demo-kit'
import { ChocolateBoxGrid } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <ChocolateBoxGrid width={330} />
    </DemoStage>
  )
}
