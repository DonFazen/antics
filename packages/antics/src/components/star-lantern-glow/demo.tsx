import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { StarLanternGlow } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 18 }}>
      <StarLanternGlow style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Mid-autumn lantern walk" style={{ width: '100%' }}>
          <div style={{ marginBottom: 12 }}>Meet by the lake at dusk. We set off once every lantern is lit.</div>
          <DemoButton>Join the walk</DemoButton>
        </DemoCard>
      </StarLanternGlow>
    </DemoStage>
  )
}
