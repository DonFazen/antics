import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { DragonDancePearl } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <DragonDancePearl style={{ width: 380, maxWidth: '100%' }}>
        <DemoCard title="New year parade" style={{ width: '100%' }}>
          <div style={{ marginBottom: 14 }}>The dragon leaves the east gate at seven and winds its way to the market square. Bring earplugs.</div>
          <DemoButton>Show the route</DemoButton>
        </DemoCard>
      </DragonDancePearl>
    </DemoStage>
  )
}
