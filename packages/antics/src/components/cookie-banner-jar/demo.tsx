import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CookieBannerJar } from './index'

export default function Demo() {
  const [round, setRound] = useState(0)
  const [choice, setChoice] = useState('')
  const [closed, setClosed] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: '180px 24px 20px', justifyContent: 'flex-end', overflow: 'hidden', position: 'relative' }}>
      <CookieBannerJar key={round} onChoice={setChoice} onClosed={() => setClosed(true)} style={{ width: 520, maxWidth: '100%' }} />
      {closed && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 14 }}>
          <div style={{ color: 'var(--muted)' }}>{choice === 'accept' ? 'Cookies accepted.' : 'Cookies rejected.'} Saved.</div>
          <DemoButton
            onClick={() => {
              setClosed(false)
              setRound(round + 1)
            }}
          >
            Show it again
          </DemoButton>
        </div>
      )}
    </DemoStage>
  )
}
