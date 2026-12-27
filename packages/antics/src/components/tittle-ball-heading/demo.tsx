import { DemoStage } from '../../demo-kit'
import { TittleBallHeading } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 120, textAlign: 'center' }}>
      <TittleBallHeading style={{ fontSize: 'clamp(36px, 8vw, 64px)', fontWeight: 800, letterSpacing: '-.01em', lineHeight: 1.15 }} />
      <p style={{ margin: 0, color: 'var(--muted)', maxWidth: 360 }}>Fidget-friendly stationery for busy desks.</p>
    </DemoStage>
  )
}
