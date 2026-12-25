import { DemoNav, DemoStage } from '../../demo-kit'
import { OonjalSwingBadge } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 56 }}>
      <OonjalSwingBadge label="Onam sale" at={0.72} style={{ width: 460, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </OonjalSwingBadge>
    </DemoStage>
  )
}
