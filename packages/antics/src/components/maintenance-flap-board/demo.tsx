import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MaintenanceFlapBoard } from './index'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [entered, setEntered] = useState(false)
  return (
    <DemoStage style={{ padding: 16 }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          padding: '24px 16px',
          maxWidth: '100%',
          boxSizing: 'border-box',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontWeight: 600, color: 'var(--fg)' }}>
          {open ? 'We are back. Thanks for waiting.' : 'Down for scheduled maintenance'}
        </div>
        <MaintenanceFlapBoard text="BACK 14:30" open={open} onEnter={() => setEntered(true)} />
        <div style={{ fontSize: 13, color: 'var(--muted)', minHeight: 20 }}>
          {open
            ? entered
              ? 'You pressed the board: this is where the app would open.'
              : 'The board is now the way in. Press it.'
            : 'Your work is saved. Nothing to do but wait (or flick the flaps).'}
        </div>
        <DemoButton
          onClick={() => {
            setEntered(false)
            setOpen((v) => !v)
          }}
          style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          {open ? 'Simulate maintenance' : 'Simulate recovery'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
