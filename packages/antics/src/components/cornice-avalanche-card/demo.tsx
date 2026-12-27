import { DemoCard, DemoStage } from '../../demo-kit'
import { CorniceAvalancheCard } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 376, paddingTop: 60 }}>
      <CorniceAvalancheCard depth={44} style={{ width: 400, maxWidth: '100%', display: 'grid', gap: 62 }}>
        <DemoCard title="North ridge" style={{ width: '100%' }}>
          Fresh snow overnight. Please do not touch the edge.
        </DemoCard>
        <DemoCard title="Valley lodge" style={{ width: '100%' }}>
          Two rooms free, breakfast until ten.
        </DemoCard>
      </CorniceAvalancheCard>
    </DemoStage>
  )
}
