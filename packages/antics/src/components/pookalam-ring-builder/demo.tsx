import { DemoStage } from '../../demo-kit'
import { PookalamRingBuilder } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ padding: '14px 16px' }}>
      <PookalamRingBuilder>
        <div style={{ width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(140deg,#1fa37a,#0c5f5a)', color: '#fff', fontWeight: 700, fontSize: 19 }}>MK</div>
      </PookalamRingBuilder>
    </DemoStage>
  )
}
