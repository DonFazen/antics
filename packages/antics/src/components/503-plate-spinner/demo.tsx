import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PlateSpinner503 } from './index'

export default function Demo() {
  const [ready, setReady] = useState(false)
  const [tries, setTries] = useState(0)
  return (
    <DemoStage style={{ padding: 16 }}>
      <PlateSpinner503
        ready={ready}
        style={{
          width: 420,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: '12px 16px 16px',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--muted)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontWeight: 600, color: 'var(--fg)' }}>{ready ? 'There is room now. Come on in.' : 'We are at capacity right now'}</div>
        <div style={{ fontSize: 13, margin: '4px 0 12px', minHeight: 20 }}>
          {ready
            ? 'Thanks for keeping the plates up.'
            : tries
              ? `Still full (checked ${tries} ${tries === 1 ? 'time' : 'times'}). We keep trying for you.`
              : 'You are let in as soon as a server frees up.'}
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <DemoButton onClick={() => setTries((n) => n + 1)} disabled={ready} style={ready ? { opacity: 0.5 } : undefined}>
            Try now
          </DemoButton>
          <DemoButton
            onClick={() => {
              setTries(0)
              setReady((v) => !v)
            }}
            style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
          >
            {ready ? 'Simulate overload' : 'Simulate capacity'}
          </DemoButton>
        </div>
      </PlateSpinner503>
    </DemoStage>
  )
}
