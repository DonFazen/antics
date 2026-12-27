import { DemoCard, DemoStage } from '../../demo-kit'
import { HailBounceClatter } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 40 }}>
      <HailBounceClatter style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Weather warning" style={{ width: '100%', cursor: 'pointer', borderRadius: 6 }}>
          Hail showers this afternoon. Best leave the bike indoors.
        </DemoCard>
      </HailBounceClatter>
    </DemoStage>
  )
}
