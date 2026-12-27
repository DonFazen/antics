import { DemoStage } from '../../demo-kit'
import { LohriBonfireToss } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 370, paddingBottom: 26 }}>
      <LohriBonfireToss style={{ width: 460, maxWidth: '100%' }}>
        <div style={{ padding: '22px 24px', borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 19, fontWeight: 700 }}>Bonfire night, 13 January</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>Bring a shawl. We have the peanuts.</div>
        </div>
      </LohriBonfireToss>
    </DemoStage>
  )
}
