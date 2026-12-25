import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { RageClickSoother } from './index'

const ghost = { padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const field = {
  font: 'inherit',
  fontSize: 14,
  color: 'var(--fg)',
  background: 'var(--panel-2)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '8px 10px',
  width: '100%',
  boxSizing: 'border-box' as const,
}

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [raged, setRaged] = useState(0)
  return (
    <DemoStage>
      <RageClickSoother targets="button" open={open} onOpenChange={setOpen} onRage={() => setRaged((n) => n + 1)} style={{ width: 380, maxWidth: '100%' }}>
        <div style={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--fg)', padding: '18px 18px 64px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontWeight: 600 }}>Profile</span>
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>Saving is stuck today.</span>
          </div>
          <input aria-label="Display name" defaultValue="Sam Rivers" style={field} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <DemoButton>Save changes</DemoButton>
            <DemoButton style={ghost}>Cancel</DemoButton>
          </div>
        </div>
      </RageClickSoother>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>Click "Save changes" four times fast, or</span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={ghost}>
          {open ? 'Dismiss' : 'Soothe it for me'}
        </DemoButton>
        {raged > 0 && <span>onRage fired {raged}×</span>}
      </div>
    </DemoStage>
  )
}
