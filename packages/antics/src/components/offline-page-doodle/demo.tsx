import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { OfflinePageDoodle } from './index'

export default function Demo() {
  const [offline, setOffline] = useState(true)
  return (
    <DemoStage style={{ minHeight: 380, padding: '20px 24px' }}>
      <OfflinePageDoodle offline={offline} style={{ width: '100%', maxWidth: 620 }}>
        <div style={{ height: 262, boxSizing: 'border-box', padding: 22, background: 'var(--panel-2)', borderRadius: 8 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{offline ? 'Dashboard, from 2 hours ago' : 'Dashboard, just now'}</div>
          <div style={{ display: 'flex', gap: 12, margin: '16px 0' }}>
            {[['Visits', '1,204', '1,391'], ['Orders', '86', '97'], ['Refunds', '3', '3']].map(([k, a, b]) => (
              <div key={k} style={{ flex: 1, padding: 12, borderRadius: 10, background: 'var(--panel)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{k}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{offline ? a : b}</div>
              </div>
            ))}
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 14 }}>{offline ? 'You are offline. This page will refresh by itself.' : 'You are back online and everything is fresh.'}</div>
        </div>
      </OfflinePageDoodle>
      <DemoButton onClick={() => setOffline(!offline)}>{offline ? 'Back online' : 'Go offline'}</DemoButton>
    </DemoStage>
  )
}
