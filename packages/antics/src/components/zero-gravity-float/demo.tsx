import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ZeroGravityFloat } from './index'

const pill = { padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--panel-2)', color: 'var(--fg)', fontSize: 14, fontWeight: 600 } as const

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: 0, justifyContent: 'stretch', alignItems: 'stretch' }}>
      <ZeroGravityFloat open={open} onOpenChange={setOpen} style={{ flex: 1, minHeight: 380, overflow: 'hidden', borderRadius: 'inherit', color: 'var(--fg)', display: 'grid', alignItems: 'center' }}>
        <div style={{ padding: '26px 8%' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 30, fontWeight: 800 }}>Orbit Notes</h2>
          <p style={{ margin: '0 0 18px', color: 'var(--muted)', maxWidth: 420, lineHeight: 1.5 }}>A tidy place for untidy thoughts.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            {['Ideas 12', 'Recipes 7', 'To read 31', 'Trips 4'].map((t) => (
              <div key={t} data-float="" style={pill}>
                {t}
              </div>
            ))}
            <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
              <circle cx="21" cy="21" r="13" fill="#ffb454" />
              <ellipse cx="21" cy="21" rx="20" ry="5.5" fill="none" stroke="#ff7a90" strokeWidth="3" transform="rotate(-18 21 21)" />
            </svg>
          </div>
          <DemoButton onClick={() => setOpen(true)}>Turn off gravity</DemoButton>
        </div>
      </ZeroGravityFloat>
    </DemoStage>
  )
}
