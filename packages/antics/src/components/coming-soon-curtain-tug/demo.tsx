import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ComingSoonCurtainTug } from './index'

const BARS = [38, 62, 47, 80, 58, 92, 70, 54, 86]

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [notify, setNotify] = useState(false)
  return (
    <DemoStage style={{ gap: 14 }}>
      <ComingSoonCurtainTug open={open} style={{ width: 440, maxWidth: '100%', border: '1px solid var(--border)' }}>
        <div style={{ height: 190, boxSizing: 'border-box', padding: '26px 64px 20px', background: 'var(--panel)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontWeight: 700, color: 'var(--fg)' }}>Team dashboards</div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            {BARS.map((v, i) => (
              <div key={i} style={{ flex: 1, height: `${v}%`, borderRadius: 4, background: i % 3 ? 'var(--accent)' : '#f0a35e' }} />
            ))}
          </div>
        </div>
      </ComingSoonCurtainTug>
      <div style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>
        {open ? 'Team dashboards are here.' : notify ? 'We will email you on launch day.' : 'Team dashboards are coming soon. Tug the curtain for a peek.'}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <DemoButton onClick={() => setNotify(true)} disabled={open || notify} style={open || notify ? { opacity: 0.5 } : undefined}>
          Notify me
        </DemoButton>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}>
          {open ? 'Close the curtain' : 'Simulate launch'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
