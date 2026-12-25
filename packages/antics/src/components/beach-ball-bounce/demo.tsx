import { DemoPrompt, DemoStage } from '../../demo-kit'
import { BeachBallBounce } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 56 }}>
      <BeachBallBounce height={200} style={{ width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Out of office until Monday…" style={{ width: '100%' }} />
      </BeachBallBounce>
    </DemoStage>
  )
}
