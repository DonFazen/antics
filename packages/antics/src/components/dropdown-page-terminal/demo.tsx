import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { DropdownPageTerminal } from './index'

const box = { padding: '12px 14px', borderRadius: 10, background: 'var(--panel-2)', border: '1px solid var(--border)', fontSize: 14, lineHeight: 1.45, color: 'var(--muted)' } as const
const h = { margin: '0 0 3px', fontSize: 15, color: 'var(--fg)' } as const

export default function Demo() {
  const [booked, setBooked] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: 0, justifyContent: 'stretch', alignItems: 'stretch' }}>
      <DropdownPageTerminal height={62} style={{ height: 380, borderRadius: 'inherit' }}>
        <div style={{ height: 380, boxSizing: 'border-box', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14, color: 'var(--fg)' }}>
          <header data-section="intro" style={{ paddingRight: 60 }}>
            <div style={{ fontSize: 24, fontWeight: 800 }}>The Little Observatory</div>
            <div style={{ color: 'var(--muted)', fontSize: 14 }}>Open on clear nights. Bring a jumper.</div>
          </header>
          <div style={{ flex: 1, minHeight: 0, borderRadius: 10, overflow: 'hidden', background: 'linear-gradient(#131a44,#3a3f86 70%,#7a5aa0)' }}>
            <svg viewBox="0 0 400 130" width="100%" height="100%" style={{ overflow: 'visible' }} aria-hidden="true">
              <path fill="#fff" d="M40 30h2v2h-2zM-60 40h3v3h-3zM-130 74h2v2h-2zM-170 22h2v2h-2zM450 34h3v3h-3zM520 70h2v2h-2zM560 26h2v2h-2zM90 62h2v2h-2zM130 22h3v3h-3zM262 28h2v2h-2zM300 60h3v3h-3zM352 24h2v2h-2zM330 88h2v2h-2zM66 92h2v2h-2z" />
              <ellipse cx="318" cy="34" rx="22" ry="5" fill="none" stroke="#ffcf87" strokeWidth="2.5" transform="rotate(-16 318 34)" />
              <circle cx="318" cy="34" r="10" fill="#f6b46a" />
              <path fill="#1d2150" d="M-400 112q300-20 600-2t600-8v40H-400z" />
              <path fill="#e8ebf5" d="M162 72a38 38 0 0 1 76 0v4h-76zM168 78h64v38h-64z" />
              <path fill="#2a2f63" d="M206 36l12-14 8 6-12 16zM193 92h14v24h-14z" />
              <path fill="#0002" d="M200 34a38 38 0 0 1 38 38v4h-20q0-28-18-42zM216 78h16v38h-16z" />
            </svg>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 10 }}>
            <section data-section="tonight" style={box}>
              <h3 style={h}>Tonight</h3>Saturn at nine.
            </section>
            <section data-section="tickets" style={box}>
              <h3 style={h}>Tickets</h3>$6, cocoa included.
            </section>
            <section data-section="roof" style={box}>
              <h3 style={h}>Roof</h3>Mostly attached.
            </section>
          </div>
          <div>
            <DemoButton onClick={() => setBooked(!booked)}>{booked ? 'Booked, see you there' : 'Book a seat'}</DemoButton>
          </div>
        </div>
      </DropdownPageTerminal>
    </DemoStage>
  )
}
