import { DemoPrompt, DemoStage } from '../../demo-kit'
import { AuroraRibbonHeader } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 72 }}>
      <AuroraRibbonHeader headroom={120} style={{ width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Type to stir the northern lights…" style={{ width: '100%' }} />
      </AuroraRibbonHeader>
    </DemoStage>
  )
}
