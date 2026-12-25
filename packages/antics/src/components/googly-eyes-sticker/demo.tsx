import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { GooglyEyesSticker } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ gap: 30 }}>
      <GooglyEyesSticker eyes={[[0.8, 0]]} size={14}>
        <DemoCard title="Quarterly report">
          Everything in this card is completely serious and nothing is looking at you.
        </DemoCard>
      </GooglyEyesSticker>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
        <GooglyEyesSticker eyes={[[0.5, 0.4]]} size={10}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'var(--panel-2)',
              border: '1px solid var(--border)',
            }}
          />
        </GooglyEyesSticker>
        <GooglyEyesSticker>
          <DemoButton>Totally normal button</DemoButton>
        </GooglyEyesSticker>
      </div>
    </DemoStage>
  )
}
