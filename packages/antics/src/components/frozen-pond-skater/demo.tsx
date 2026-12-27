import { DemoStage } from '../../demo-kit'
import { FrozenPondSkater } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 370 }}>
      <FrozenPondSkater height={320} size={1.25} style={{ maxWidth: 620 }}>
        <div style={{ textAlign: 'center', color: '#1f4e74', opacity: 0.8, pointerEvents: 'none' }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>Inbox frozen over</div>
          <div style={{ fontSize: 14 }}>Nothing new until Monday</div>
        </div>
      </FrozenPondSkater>
    </DemoStage>
  )
}
