import { DemoCard, DemoNav, DemoStage } from '../../demo-kit'
import { NavbarStringLights } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 40, gap: 84 }}>
      <NavbarStringLights style={{ width: 460, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </NavbarStringLights>
      <DemoCard title="Holiday hours" style={{ width: 460 }}>
        Support is around all week. Replies may arrive a little slower, and a little merrier.
      </DemoCard>
    </DemoStage>
  )
}
