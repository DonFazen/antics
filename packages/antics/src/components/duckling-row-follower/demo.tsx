import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { DucklingRowFollower } from './index'

export default function Demo() {
  return (
    <DucklingRowFollower style={{ width: '100%' }}>
      <DemoStage style={{ minHeight: 380, padding: '24px 24px 90px' }}>
        <div data-solid="" style={{ borderRadius: 12 }}>
          <DemoCard title="Millbrook pond walk">
            A flat, easy hour around the water. Mind the ducks.
            <div style={{ marginTop: 14 }}>
              <DemoButton>Get directions</DemoButton>
            </div>
          </DemoCard>
        </div>
      </DemoStage>
    </DucklingRowFollower>
  )
}
