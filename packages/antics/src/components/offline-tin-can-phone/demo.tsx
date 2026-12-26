import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { OfflineTinCanPhone } from './index'

export default function Demo() {
  const [online, setOnline] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: 16 }}>
      <OfflineTinCanPhone online={online} style={{ width: '100%', maxWidth: 560 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{online ? 'Someone picked up' : 'Nobody is on the line'}</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            {online ? 'You are back online.' : 'You are offline. Messages will send when you are back.'}
          </div>
        </div>
      </OfflineTinCanPhone>
      <DemoButton onClick={() => setOnline(!online)}>{online ? 'Drop the network' : 'Bring the network back'}</DemoButton>
    </DemoStage>
  )
}
