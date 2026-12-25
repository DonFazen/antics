import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { OfflineMorseKey } from './index'

export default function Demo() {
  const [online, setOnline] = useState(false)
  const [checks, setChecks] = useState(0)
  return (
    <DemoStage>
      <OfflineMorseKey
        online={online}
        onCheck={() => setChecks((n) => n + 1)}
        style={{
          width: 500,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 16,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          fontSize: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
          <span
            aria-hidden="true"
            style={{ width: 8, height: 8, borderRadius: 8, flex: 'none', background: online ? '#4ade80' : '#f59e0b' }}
          />
          {online ? 'Back online' : 'You are offline'}
        </div>
        <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4, lineHeight: 1.45 }}>
          {online
            ? 'Everything is synced.'
            : checks
              ? `Checked ${checks} ${checks > 1 ? 'times' : 'time'}, still no connection. Your changes are kept on this device.`
              : 'Your changes are kept on this device. Retry checks the connection.'}
        </div>
      </OfflineMorseKey>
      <DemoButton
        onClick={() => {
          setChecks(0)
          setOnline((v) => !v)
        }}
        style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
      >
        {online ? 'Simulate going offline' : 'Simulate reconnect'}
      </DemoButton>
    </DemoStage>
  )
}
