import { DemoStage } from '../../demo-kit'
import { LanyardIdBadge } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 0, justifyContent: 'flex-start' }}>
      <LanyardIdBadge name="Ada Park" role="Speaker" org="DevConf" style={{ width: 'min(100%, 420px)' }} />
    </DemoStage>
  )
}
