import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PageBarrelRoll } from './index'

const ghost: CSSProperties = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const kbd: CSSProperties = {
  display: 'inline-block',
  padding: '1px 7px',
  borderRadius: 5,
  border: '1px solid var(--border)',
  background: 'var(--panel-2)',
  color: 'var(--fg)',
  fontWeight: 700,
}
const ROWS = [
  ['Flight AN 204', 'On time'],
  ['Gate', 'B12'],
  ['Seat', '14A, window'],
]

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ padding: '14px 24px' }}>
      <PageBarrelRoll
        open={open}
        onOpenChange={setOpen}
        style={{
          width: 380,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: '14px 18px',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 800, color: 'var(--accent)' }}>✈ acme air</span>
          <span style={{ flex: 1 }} />
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>Boarding pass</span>
        </div>
        <div style={{ marginTop: 12 }}>
          {ROWS.map(([k, v]) => (
            <div key={k} style={{ display: 'flex', padding: '5px 0', borderTop: '1px solid var(--border)', fontSize: 14 }}>
              <span style={{ color: 'var(--muted)', flex: 1 }}>{k}</span>
              <span style={{ fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <DemoButton style={{ padding: '7px 14px' }}>Check in</DemoButton>
          <DemoButton style={{ ...ghost, padding: '7px 14px' }}>Change seat</DemoButton>
        </div>
      </PageBarrelRoll>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>
          Press <span style={kbd}>R</span> <span style={kbd}>R</span> and hold to keep rolling, or
        </span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ ...ghost, padding: '6px 12px' }}>
          {open ? 'Level out' : 'Do a barrel roll'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
