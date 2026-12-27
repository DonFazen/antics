import { DemoButton, DemoStage } from '../../demo-kit'
import { CampfireEmberPoke } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 26, minHeight: 376 }}>
      <CampfireEmberPoke size={130} style={{ width: 520, maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 18 }}>No trips planned</div>
        <DemoButton>Plan a trip</DemoButton>
      </CampfireEmberPoke>
    </DemoStage>
  )
}
