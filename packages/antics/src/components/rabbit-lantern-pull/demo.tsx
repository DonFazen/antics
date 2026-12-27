import { DemoNav, DemoStage } from '../../demo-kit'
import { RabbitLanternPull } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 110 }}>
      <RabbitLanternPull style={{ width: 460, maxWidth: '100%' }}>
        <DemoNav items={['Stalls', 'Parade', 'Map']} style={{ width: '100%' }} />
      </RabbitLanternPull>
    </DemoStage>
  )
}
