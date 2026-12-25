import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MaintenancePipePuzzle } from './index'

export default function Demo() {
  const [done, setDone] = useState(false)
  return (
    <DemoStage style={{ padding: 16, gap: 12 }}>
      <MaintenancePipePuzzle
        done={done}
        style={{
          width: 460,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 14,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--muted)',
          fontSize: 14,
        }}
      >
        <div style={{ textAlign: 'center', lineHeight: 1.45 }}>
          <div style={{ color: 'var(--fg)', fontWeight: 600 }}>
            {done ? 'We are back. Thanks for waiting.' : 'Down for scheduled maintenance'}
          </div>
          {done ? 'Everything is where you left it. ' : 'Back around 14:30. Your work is saved. '}
          <a href="#status" style={{ color: 'var(--accent)' }}>
            {done ? 'Continue to the app' : 'Status page'}
          </a>
        </div>
      </MaintenancePipePuzzle>
      <DemoButton
        onClick={() => setDone((v) => !v)}
        style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
      >
        {done ? 'Simulate maintenance' : 'Simulate recovery'}
      </DemoButton>
    </DemoStage>
  )
}
