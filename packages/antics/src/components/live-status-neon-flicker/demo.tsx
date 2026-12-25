import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { LiveStatusNeonFlicker } from './index'

export default function Demo() {
  const [live, setLive] = useState(true)

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '18px 20px',
          width: 400,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600 }}>Acme 2.0</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>{live ? 'Launched today, 09:00' : 'Scheduled for today'}</div>
          </div>
          <LiveStatusNeonFlicker on={live}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '5px 12px 5px 10px',
                border: '2px solid currentColor',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: '0.14em',
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'currentColor' }} />
              LIVE
            </span>
          </LiveStatusNeonFlicker>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, color: 'var(--muted)', fontSize: 13 }}>
          {['Changelog', 'Docs', 'Press kit'].map((item) => (
            <span key={item} style={{ flex: 1, textAlign: 'center', padding: '8px 0', background: 'var(--panel-2)', borderRadius: 8 }}>
              {item}
            </span>
          ))}
        </div>
      </div>
      <DemoButton onClick={() => setLive(!live)}>{live ? 'Take offline' : 'Go live'}</DemoButton>
    </DemoStage>
  )
}
