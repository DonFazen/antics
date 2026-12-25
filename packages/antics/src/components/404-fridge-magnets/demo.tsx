import { DemoStage } from '../../demo-kit'
import { FridgeMagnets404 } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ padding: 16 }}>
      <div style={{ width: 620, maxWidth: '100%', containerType: 'inline-size' }}>
        <FridgeMagnets404
          href="#home"
          style={{
            fontSize: 'clamp(16px, 6.7cqi, 26px)',
            boxSizing: 'border-box',
            padding: '28px 12px 22px',
            background: 'linear-gradient(180deg, var(--panel-2), var(--panel))',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--muted)',
          }}
        />
      </div>
    </DemoStage>
  )
}
