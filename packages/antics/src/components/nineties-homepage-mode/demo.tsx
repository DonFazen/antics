import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { NinetiesHomepageMode } from './index'

const ghost: CSSProperties = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const link: CSSProperties = { color: 'var(--accent)', textDecoration: 'none', fontSize: 14 }

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ gap: 12 }}>
      <NinetiesHomepageMode
        open={open}
        onOpenChange={setOpen}
        style={{
          width: 420,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: '14px 18px',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
        }}
      >
        <h3 style={{ margin: 0, fontSize: 18 }}>Sam's corner of the web</h3>
        <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 14, lineHeight: 1.5 }}>Notes on synths, sourdough and side projects.</p>
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 8 }}>
          {['About', 'Projects', 'Guestbook'].map((item) => (
            <a key={item} href={'#' + item.toLowerCase()} onClick={(e) => e.preventDefault()} style={link}>
              {item}
            </a>
          ))}
        </div>
        <hr style={{ border: 0, height: 1, background: 'var(--border)', margin: '12px 0' }} />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <input
            aria-label="Your email"
            placeholder="you@example.com"
            style={{
              font: 'inherit',
              fontSize: 14,
              padding: '6px 10px',
              flex: '0 1 180px',
              minWidth: 0,
              color: 'var(--fg)',
              background: 'var(--panel-2)',
              border: '1px solid var(--border)',
              borderRadius: 8,
            }}
          />
          <DemoButton style={{ padding: '6px 12px' }}>Subscribe</DemoButton>
        </div>
      </NinetiesHomepageMode>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>
          Find the faint <b style={{ color: 'var(--fg)' }}>π</b> in the card's corner, or
        </span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ ...ghost, padding: '6px 12px' }}>
          {open ? 'Back to the present' : 'Dial back to 1996'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
