import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { BanderitasRepinBunting } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, paddingBottom: 60 }}>
      <BanderitasRepinBunting style={{ width: 480, maxWidth: '100%' }}>
        <DemoCard title="" style={{ width: '100%', padding: '108px 22px 22px' }}>
          <div style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Town fiesta, all weekend</div>
          <div style={{ marginBottom: 14 }}>Street food from noon, brass bands at six, dancing until the lights go out.</div>
          <DemoButton>Save my spot</DemoButton>
        </DemoCard>
      </BanderitasRepinBunting>
    </DemoStage>
  )
}
