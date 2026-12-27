import { DemoNav, DemoStage } from '../../demo-kit'
import { SpiderThreadDrop } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 28, minHeight: 370 }}>
      <SpiderThreadDrop size={1.5} length={115} room={275} style={{ width: 480, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </SpiderThreadDrop>
    </DemoStage>
  )
}
