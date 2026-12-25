import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { SafeDial403 } from './index'

export default function Demo() {
  const [granted, setGranted] = useState(false)
  const [asked, setAsked] = useState(false)
  return (
    <DemoStage style={{ padding: 16, gap: 12 }}>
      <SafeDial403
        granted={granted}
        size={104}
        style={{
          width: 460,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 16,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--muted)',
          fontSize: 14,
        }}
      >
        <div style={{ lineHeight: 1.45 }}>
          <div style={{ color: 'var(--fg)', fontWeight: 600 }}>
            {granted ? 'Access granted' : '403 · Billing is private'}
          </div>
          {granted ? 'The owner approved your request.' : 'Only workspace owners can open it.'}
        </div>
        <DemoButton onClick={() => setAsked(true)} disabled={asked && !granted} style={{ alignSelf: 'flex-start' }}>
          {granted ? 'Open Billing' : asked ? 'Request sent' : 'Request access'}
        </DemoButton>
      </SafeDial403>
      <DemoButton
        onClick={() => {
          setAsked(false)
          setGranted((v) => !v)
        }}
        style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
      >
        {granted ? 'Simulate access removed' : 'Simulate access granted'}
      </DemoButton>
    </DemoStage>
  )
}
