import { DemoNav, DemoStage } from '../../demo-kit'
import { PrideFlagCloth } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 70 }}>
      <PrideFlagCloth style={{ width: 460, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </PrideFlagCloth>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Wave the cursor past the flag, or click it</div>
    </DemoStage>
  )
}
