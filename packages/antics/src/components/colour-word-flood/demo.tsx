import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ColourWordFlood } from './index'

const ghost: CSSProperties = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const BARS = [44, 70, 52, 88, 64]

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage>
      <ColourWordFlood
        open={open}
        onOpenChange={setOpen}
        style={{
          width: 420,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 18,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          color: 'var(--fg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 800, color: 'var(--accent)' }}>◆ acme</span>
          <span style={{ flex: 1 }} />
          <a href="#plans" onClick={(e) => e.preventDefault()} style={{ color: 'var(--accent)', fontSize: 14 }}>
            See all plans
          </a>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, marginTop: 14 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Team plan</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>Unlimited projects and a shared inbox.</div>
            <div style={{ height: 6, borderRadius: 3, background: 'var(--panel-2)', marginTop: 12, overflow: 'hidden' }}>
              <div style={{ width: '64%', height: '100%', background: 'var(--accent)' }} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 64 }}>
            {BARS.map((v, i) => (
              <div key={i} style={{ width: 12, height: v + '%', borderRadius: '3px 3px 0 0', background: 'var(--accent)', opacity: 0.45 + i * 0.13 }} />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, paddingRight: 80 }}>
          <DemoButton style={{ padding: '7px 14px' }}>Upgrade</DemoButton>
          <DemoButton style={{ ...ghost, padding: '7px 14px' }}>Compare</DemoButton>
        </div>
      </ColourWordFlood>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>
          Type <b style={{ color: 'var(--fg)' }}>teal</b>, <b style={{ color: 'var(--fg)' }}>coral</b>, <b style={{ color: 'var(--fg)' }}>gold</b> or{' '}
          <b style={{ color: 'var(--fg)' }}>violet</b>, then <b style={{ color: 'var(--fg)' }}>reset</b>, or
        </span>
        <DemoButton onClick={() => setOpen((v) => !v)} style={{ ...ghost, padding: '6px 12px' }}>
          {open ? 'Wash it back' : 'Paint it teal'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
