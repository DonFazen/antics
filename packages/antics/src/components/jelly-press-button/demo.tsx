import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { JellyPressButton } from './index'

export default function Demo() {
  const [clicks, setClicks] = useState(0)
  const click = () => setClicks((n) => n + 1)
  return (
    <DemoStage style={{ gap: 28 }}>
      <JellyPressButton>
        <DemoButton onClick={click} style={{ fontSize: 22, padding: '18px 44px', borderRadius: 18 }}>
          Press me
        </DemoButton>
      </JellyPressButton>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
        <JellyPressButton squish={0.6} wobble={0.6}>
          <DemoButton
            onClick={click}
            style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
          >
            Firm
          </DemoButton>
        </JellyPressButton>
        <JellyPressButton squish={1.5} wobble={1.8}>
          <DemoButton
            onClick={click}
            style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
          >
            Extra wobbly
          </DemoButton>
        </JellyPressButton>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 13 }} aria-live="polite">
        {clicks ? `Clicked ${clicks} time${clicks === 1 ? '' : 's'}. Still a real button.` : 'Try the edges, or Tab and press Space.'}
      </div>
    </DemoStage>
  )
}
