import { DemoCard, DemoStage } from '../../demo-kit'
import { KumquatTreeDecorate } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 48 }}>
      <KumquatTreeDecorate style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Visiting hours for the holiday" style={{ width: '100%' }}>
          Drop in any time after ten. There will be tea, sweets and far too many oranges.
        </DemoCard>
      </KumquatTreeDecorate>
    </DemoStage>
  )
}
