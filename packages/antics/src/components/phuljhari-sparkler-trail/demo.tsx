import { DemoButton, DemoStage } from '../../demo-kit'
import { PhuljhariSparklerTrail } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ padding: 20 }}>
      <PhuljhariSparklerTrail style={{ width: '100%', maxWidth: 680 }}>
        <div
          style={{
            minHeight: 320,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
            background: 'var(--panel)',
            boxSizing: 'border-box',
            textAlign: 'center',
            padding: '20px 20px 60px',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 700 }}>Happy Diwali</div>
          <div style={{ color: 'var(--muted)', fontSize: 14 }}>Write a wish in light.</div>
          <DemoButton>Send greeting</DemoButton>
        </div>
      </PhuljhariSparklerTrail>
    </DemoStage>
  )
}
