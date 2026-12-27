import { DemoCard, DemoNav, DemoStage } from '../../demo-kit'
import { AcornDropBounce } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 26, minHeight: 376 }}>
      <AcornDropBounce solids="nav, [data-solid] > div" size={1.35} style={{ width: 560, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} items={['Trails', 'Map', 'Shop']} />
        <div data-solid="" style={{ marginTop: 120, width: '52%' }}>
          <DemoCard title="Oak loop" style={{ width: '100%' }}>4 km, mostly flat</DemoCard>
        </div>
        <div data-solid="" style={{ marginTop: -30, marginLeft: 'auto', width: '40%' }}>
          <DemoCard title="Mill path" style={{ width: '100%' }}>Muddy</DemoCard>
        </div>
      </AcornDropBounce>
    </DemoStage>
  )
}
