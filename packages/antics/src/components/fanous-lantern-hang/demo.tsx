import { DemoNav, DemoStage } from '../../demo-kit'
import { FanousLanternHang } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', overflow: 'hidden' }}>
      <FanousLanternHang style={{ width: 640, maxWidth: '100%' }}>
        <DemoNav items={['Menu', 'Tables', 'Visit']} style={{ width: '100%' }} />
      </FanousLanternHang>
    </DemoStage>
  )
}
