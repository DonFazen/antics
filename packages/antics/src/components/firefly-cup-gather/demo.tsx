import { DemoPrompt, DemoStage } from '../../demo-kit'
import { FireflyCupGather } from './index'

export default function Demo() {
  return (
    <DemoStage>
      <FireflyCupGather count={16} spread={110} style={{ width: 420, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Hold the mouse down out here…" style={{ width: '100%' }} />
      </FireflyCupGather>
    </DemoStage>
  )
}
