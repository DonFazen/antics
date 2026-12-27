import { DemoCard, DemoStage } from '../../demo-kit'
import { SparklerHeadingTrace } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 370 }}>
      <SparklerHeadingTrace style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, maxWidth: '100%' }}>
        <h2 style={{ margin: 0, fontSize: 'clamp(40px, 11vw, 84px)', lineHeight: 1.05, fontWeight: 800, letterSpacing: '.01em', textAlign: 'center' }}>Midnight</h2>
        <DemoCard title="Countdown party" style={{ width: 330 }}>
          Doors at nine. Sparklers by the river at five to twelve.
        </DemoCard>
      </SparklerHeadingTrace>
    </DemoStage>
  )
}
