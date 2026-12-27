import { DemoCard, DemoStage } from '../../demo-kit'
import { DandelionBlowSeeds } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 40 }}>
      <DandelionBlowSeeds style={{ width: 480, maxWidth: '100%' }}>
        <DemoCard title="Make a wish" style={{ width: '100%' }}>
          The garden opens again on the first of May. Leave your address and we will let you know.
        </DemoCard>
      </DandelionBlowSeeds>
    </DemoStage>
  )
}
