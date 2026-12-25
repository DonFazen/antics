import { DemoButton, DemoStage } from '../../demo-kit'
import { IdleVineGrowth } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ gap: 20 }}>
      <IdleVineGrowth idleAfter={1} speed={70} radius={14} style={{ width: 340, maxWidth: '100%' }}>
        <div
          style={{
            boxSizing: 'border-box',
            padding: 18,
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 14,
          }}
        >
          <div style={{ color: 'var(--fg)', fontWeight: 600 }}>Untitled draft</div>
          <div style={{ color: 'var(--muted)', fontSize: 13, margin: '4px 0 12px' }}>Last edited 3 weeks ago</div>
          <input
            aria-label="Draft title"
            placeholder="Give it a title…"
            style={{
              display: 'block',
              width: '100%',
              boxSizing: 'border-box',
              font: 'inherit',
              fontSize: 14,
              color: 'var(--fg)',
              background: 'var(--panel-2)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '9px 12px',
              marginBottom: 12,
            }}
          />
          <DemoButton>Keep writing</DemoButton>
        </div>
      </IdleVineGrowth>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Leave it alone and it overgrows. Sweep a stem to trim it; type to send the vines back.</div>
    </DemoStage>
  )
}
