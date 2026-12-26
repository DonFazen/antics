import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { DeepKeycapButton } from './index'

export default function Demo() {
  const [typed, setTyped] = useState('Queue: 3 tracks')
  return (
    <DemoStage style={{ minHeight: 380, gap: 30 }}>
      <div style={{ color: 'var(--muted)', fontSize: 15 }}>{typed}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        <DeepKeycapButton hotkey="j" onClick={() => setTyped('Back ten seconds')}>
          J
        </DeepKeycapButton>
        <DeepKeycapButton hotkey="k" onClick={() => setTyped('Paused')}>
          K
        </DeepKeycapButton>
        <DeepKeycapButton hotkey="l" onClick={() => setTyped('Forward ten seconds')}>
          L
        </DeepKeycapButton>
        <DeepKeycapButton hotkey="g" color="#ff6a4d" legendColor="#ffffff" glow="#ffb03a" onClick={() => setTyped('We are live!')} style={{ minWidth: 150 }}>
          Go live
        </DeepKeycapButton>
      </div>
    </DemoStage>
  )
}
