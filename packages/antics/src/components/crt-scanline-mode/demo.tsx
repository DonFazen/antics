import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CrtScanlineMode } from './index'

const BARS = [38, 62, 45, 80, 56, 92, 70]

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage>
      <CrtScanlineMode open={open} onOpenChange={setOpen} style={{ width: 420, maxWidth: '100%' }}>
        <div
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            color: 'var(--fg)',
            padding: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontWeight: 700 }}>Weekly signups</span>
            <span style={{ flex: 1 }} />
            <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 22 }}>1,284</span>
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>Up 12% on last week</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 92, marginTop: 16 }}>
            {BARS.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: v + '%',
                  borderRadius: '4px 4px 0 0',
                  background: i === 5 ? 'var(--accent)' : 'var(--panel-2)',
                  border: '1px solid var(--border)',
                  boxSizing: 'border-box',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <DemoButton style={{ padding: '6px 12px' }}>Export</DemoButton>
            <DemoButton style={{ padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}>
              Filter
            </DemoButton>
          </div>
        </div>
      </CrtScanlineMode>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13 }}>
        <span>
          Type <b style={{ color: 'var(--fg)', letterSpacing: 2 }}>crt</b> or
        </span>
        <DemoButton
          onClick={() => setOpen((v) => !v)}
          style={{ padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          {open ? 'Switch off' : 'Switch on'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
