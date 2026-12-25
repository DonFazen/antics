import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CheatCodeHud } from './index'

const key: CSSProperties = {
  display: 'inline-block',
  minWidth: 20,
  padding: '2px 5px',
  border: '1px solid var(--border)',
  borderBottomWidth: 2,
  borderRadius: 6,
  background: 'var(--panel-2)',
  color: 'var(--fg)',
  fontSize: 12,
  textAlign: 'center',
  boxSizing: 'border-box',
}
const ghost: CSSProperties = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const link: CSSProperties = { color: 'var(--muted)', textDecoration: 'none', fontSize: 14 }

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 22 }}>
      <CheatCodeHud open={open} onOpenChange={setOpen} style={{ width: 460, maxWidth: '100%' }}>
        <div
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--fg)',
            padding: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 14 }}>
            <span style={{ fontWeight: 700 }}>acme</span>
            <span style={{ flex: 1 }} />
            {['Inbox', 'Projects', 'Team'].map((item) => (
              <a key={item} href={'#' + item.toLowerCase()} onClick={(e) => e.preventDefault()} style={link}>
                {item}
              </a>
            ))}
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.5, marginBottom: 14 }}>
            Three tasks are waiting. With the cheat on, every control here is worth points.
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <DemoButton style={{ padding: '8px 13px' }}>Approve</DemoButton>
            <DemoButton style={{ ...ghost, padding: '8px 13px' }}>Snooze</DemoButton>
            <DemoButton style={{ ...ghost, padding: '8px 13px' }}>Archive</DemoButton>
          </div>
        </div>
      </CheatCodeHud>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', justifyContent: 'center', color: 'var(--muted)', fontSize: 13 }}>
        {['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'].map((k, i) => (
          <kbd key={i} style={key}>
            {k}
          </kbd>
        ))}
        <span style={{ margin: '0 6px' }}>or</span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ ...ghost, padding: '6px 12px' }}>
          {open ? 'Put it away' : 'Enter the code'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
