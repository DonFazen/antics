import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MaintenanceConeBowling } from './index'

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: '18px 16px 16px', justifyContent: 'space-between' }}>
      <MaintenanceConeBowling open={open} style={{ width: '100%', maxWidth: 640 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 21, fontWeight: 700 }}>{open ? 'We are open again' : 'Road works until 14:30'}</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 3 }}>{open ? 'Thanks for waiting.' : 'We are upgrading a few things.'}</div>
          </div>
          <DemoButton onClick={() => setOpen(!open)}>{open ? 'Close it again' : 'Reopen the site'}</DemoButton>
        </div>
      </MaintenanceConeBowling>
    </DemoStage>
  )
}
