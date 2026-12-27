import { DemoCard, DemoStage } from '../../demo-kit'
import { SprinklerArcLawn } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 30 }}>
      <SprinklerArcLawn style={{ width: 480, maxWidth: '100%' }}>
        <DemoCard title="Watering schedule" style={{ width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
          Back lawn, every evening at seven. Skips a day when it rains.
        </DemoCard>
      </SprinklerArcLawn>
    </DemoStage>
  )
}
