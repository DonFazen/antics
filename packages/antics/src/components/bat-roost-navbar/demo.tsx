import { DemoCard, DemoNav, DemoStage } from '../../demo-kit'
import { BatRoostNavbar } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 40, minHeight: 370 }}>
      <BatRoostNavbar roosts="nav, [data-card] > div" size={1.35} count={7} room={95} style={{ width: 520, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} items={['Home', 'Stays', 'Tours']} />
        <div data-card="" style={{ display: 'flex', gap: 16, marginTop: 84 }}>
          <DemoCard title="Hill cave">Open until dusk</DemoCard>
          <DemoCard title="Old mill">Two rooms left</DemoCard>
        </div>
      </BatRoostNavbar>
    </DemoStage>
  )
}
