import { DemoPrompt, DemoStage } from '../../demo-kit'
import { SnowPile } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 56 }}>
      <SnowPile style={{ width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Let it snow…" style={{ width: '100%' }} />
      </SnowPile>
    </DemoStage>
  )
}
