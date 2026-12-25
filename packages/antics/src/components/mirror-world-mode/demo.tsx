import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MirrorWorldMode } from './index'

const ghost: CSSProperties = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const link: CSSProperties = { color: 'var(--muted)', textDecoration: 'none', fontSize: 14 }

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage>
      <MirrorWorldMode
        name="acme"
        open={open}
        onOpenChange={setOpen}
        style={{
          width: 420,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 18,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span data-mirror="" style={{ display: 'inline-block', fontWeight: 800, color: 'var(--accent)' }}>
            ◆ acme
          </span>
          <span style={{ flex: 1 }} />
          {['Home', 'Docs', 'Pricing'].map((item) => (
            <a key={item} href={'#' + item.toLowerCase()} onClick={(e) => e.preventDefault()} style={link}>
              {item}
            </a>
          ))}
        </div>
        <h3 style={{ margin: '18px 0 4px', fontSize: 18, width: 'fit-content' }}>Read this in the mirror</h3>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14, lineHeight: 1.5, width: 'fit-content' }}>
          Everything still works on this side.
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 14, alignItems: 'center' }}>
          <DemoButton style={{ padding: '7px 14px' }}>Start →</DemoButton>
          <DemoButton style={{ ...ghost, padding: '7px 14px' }}>Watch demo</DemoButton>
          <span style={{ flex: 1 }} />
          <span data-mirror="" style={{ display: 'inline-block', color: 'var(--muted)', fontSize: 12 }}>
            v2.4.1
          </span>
        </div>
      </MirrorWorldMode>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>
          Type <b style={{ color: 'var(--fg)', letterSpacing: 2 }}>emca</b> (acme, backwards) or
        </span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ ...ghost, padding: '6px 12px' }}>
          {open ? 'Step back' : 'Step through the mirror'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
