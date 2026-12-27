import { DemoNav, DemoStage } from '../../demo-kit'
import { KrathongBuildFloat } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 130 }}>
      <KrathongBuildFloat style={{ width: 520, maxWidth: '100%' }}>
        <DemoNav items={['Riverside', 'Food', 'Boats']} style={{ width: '100%' }} />
      </KrathongBuildFloat>
    </DemoStage>
  )
}
