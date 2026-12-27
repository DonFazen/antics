import { DemoButton, DemoStage } from '../../demo-kit'
import { BubbleRisePop } from './index'

const field = {
  font: 'inherit',
  fontSize: 14,
  color: 'var(--fg)',
  background: 'var(--panel)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  padding: '12px 14px',
  width: 240,
  maxWidth: '60%',
  boxSizing: 'border-box',
} as const

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 0 }}>
      <BubbleRisePop style={{ width: '100%', height: 380, marginTop: 0 }}>
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, paddingBottom: 40, boxSizing: 'border-box' }}>
          <strong style={{ fontSize: 22 }}>The Soap Club</strong>
          <input style={field} placeholder="you@example.com" aria-label="Email" />
          <DemoButton style={{ padding: '12px 34px' }}>Join</DemoButton>
        </div>
      </BubbleRisePop>
    </DemoStage>
  )
}
