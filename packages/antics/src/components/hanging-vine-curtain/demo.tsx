import { DemoNav, DemoStage } from '../../demo-kit'
import { HangingVineCurtain } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ height: 380, justifyContent: 'flex-start', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 282, left: 24, right: 24, textAlign: 'center' }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--fg)' }}>The Glasshouse</div>
        <div style={{ color: 'var(--muted)', marginTop: 6 }}>Open every day until dusk</div>
      </div>
      <HangingVineCurtain style={{ width: 620, maxWidth: '100%' }}>
        <DemoNav items={['Visit', 'Plants', 'Tickets']} style={{ width: '100%' }} />
      </HangingVineCurtain>
    </DemoStage>
  )
}
