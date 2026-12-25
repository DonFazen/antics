import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { LogoTapGravity } from './index'

const ghost: CSSProperties = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const link: CSSProperties = { color: 'var(--muted)', textDecoration: 'none', fontSize: 14 }
const chip: CSSProperties = {
  display: 'inline-block',
  padding: '3px 9px',
  borderRadius: 999,
  border: '1px solid var(--border)',
  background: 'var(--panel-2)',
  color: 'var(--fg)',
  fontSize: 12,
}

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ gap: 12 }}>
      <LogoTapGravity
        open={open}
        onOpenChange={setOpen}
        style={{
          width: 460,
          maxWidth: '100%',
          height: 250,
          boxSizing: 'border-box',
          padding: 16,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span
            data-logo=""
            title="Click me five times"
            style={{ display: 'inline-block', fontWeight: 800, cursor: 'pointer', userSelect: 'none', color: 'var(--accent)' }}
          >
            ◆ acme
          </span>
          <span style={{ flex: 1 }} />
          {['Home', 'Docs', 'Pricing'].map((item) => (
            <a key={item} href={'#' + item.toLowerCase()} onClick={(e) => e.preventDefault()} style={link}>
              {item}
            </a>
          ))}
        </div>
        <h3 style={{ margin: '18px 0 4px', fontSize: 18, width: 'fit-content' }}>Ship faster, together</h3>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14, lineHeight: 1.5, width: 'fit-content' }}>One tidy workspace for the whole team.</p>
        <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
          {['New', 'Fast', 'Open source'].map((label) => (
            <span key={label} data-gravity="" style={chip}>
              {label}
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <DemoButton>Get started</DemoButton>
          <DemoButton style={ghost}>Watch demo</DemoButton>
        </div>
      </LogoTapGravity>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13 }}>
        <span>Click the logo 5 times, or</span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ ...ghost, padding: '6px 12px' }}>
          {open ? 'Put it all back' : 'Drop everything'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
