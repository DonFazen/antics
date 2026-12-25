import { DemoPrompt, DemoStage } from '../../demo-kit'
import { DiyaRowLedge } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 72 }}>
      <DiyaRowLedge startLit={3} style={{ width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Light the row…" style={{ width: '100%' }} />
      </DiyaRowLedge>
    </DemoStage>
  )
}
