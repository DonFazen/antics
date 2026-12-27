import { DemoStage } from '../../demo-kit'
import { CandyHeartChips } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <CandyHeartChips style={{ width: 460, maxWidth: '100%', color: 'var(--fg)' }} />
    </DemoStage>
  )
}
