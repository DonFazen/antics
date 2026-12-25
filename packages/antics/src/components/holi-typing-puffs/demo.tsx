import { DemoPrompt, DemoStage } from '../../demo-kit'
import { HoliTypingPuffs } from './index'

export default function Demo() {
  return (
    <DemoStage>
      <HoliTypingPuffs style={{ width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Type a few words…" style={{ width: '100%' }} />
      </HoliTypingPuffs>
    </DemoStage>
  )
}
