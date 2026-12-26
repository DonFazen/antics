import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ReconnectCountdownYoyo } from './index'

export default function Demo() {
  const [online, setOnline] = useState(false)
  const [tries, setTries] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, padding: 16, justifyContent: 'flex-start' }}>
      <ReconnectCountdownYoyo online={online} onRetry={() => setTries((n) => n + 1)} style={{ width: '100%', maxWidth: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px 10px 16px', borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--border)', fontSize: 14 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: online ? '#2ee66b' : '#ffb020' }} />
          <span style={{ flex: 1 }}>{online ? 'Connected again.' : tries ? `Connection lost. Tried ${tries} ${tries > 1 ? 'times' : 'time'}.` : 'Connection lost. Trying again soon.'}</span>
          <DemoButton style={{ padding: '6px 12px' }} onClick={() => setOnline(!online)}>
            {online ? 'Disconnect' : 'Reconnect'}
          </DemoButton>
        </div>
      </ReconnectCountdownYoyo>
    </DemoStage>
  )
}
