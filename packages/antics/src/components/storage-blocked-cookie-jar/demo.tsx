import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { StorageBlockedCookieJar } from './index'

export default function Demo() {
  const [blocked, setBlocked] = useState(true)
  return (
    <DemoStage style={{ minHeight: 380, padding: 14 }}>
      <StorageBlockedCookieJar blocked={blocked} height={238} style={{ width: '100%', maxWidth: 560 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 12 }}>
            {blocked ? 'Your browser blocks cookies, so we cannot remember your theme or your cart.' : 'Thanks. We will remember your theme and your cart.'}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            <DemoButton onClick={() => setBlocked(!blocked)}>{blocked ? 'Allow cookies' : 'Block them again'}</DemoButton>
            <DemoButton style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}>Continue anyway</DemoButton>
          </div>
        </div>
      </StorageBlockedCookieJar>
    </DemoStage>
  )
}
