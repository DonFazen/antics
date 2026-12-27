import { DemoCard, DemoStage } from '../../demo-kit'
import { IceCreamMeltBadge } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 30 }}>
      <IceCreamMeltBadge position={0.8} style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Your order is ready" style={{ width: '100%' }}>
          Two scoops, table nine. Best enjoyed before it melts.
        </DemoCard>
      </IceCreamMeltBadge>
    </DemoStage>
  )
}
