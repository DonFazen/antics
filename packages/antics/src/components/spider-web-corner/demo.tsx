import { DemoCard, DemoStage } from '../../demo-kit'
import { SpiderWebCorner } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 370 }}>
      <SpiderWebCorner size={200} style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Attic storage" style={{ width: '100%', minHeight: 230, padding: '26px 45% 26px 24px' }}>
          Nobody has opened this one since last October.
        </DemoCard>
      </SpiderWebCorner>
    </DemoStage>
  )
}
