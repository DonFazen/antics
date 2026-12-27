import { DemoNav, DemoStage } from '../../demo-kit'
import { ConkerStringSwing } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', paddingTop: 44 }}>
      <ConkerStringSwing style={{ width: 520, maxWidth: '100%' }}>
        <DemoNav items={['Shop', 'Journal', 'About']} style={{ width: '100%' }} />
      </ConkerStringSwing>
    </DemoStage>
  )
}
