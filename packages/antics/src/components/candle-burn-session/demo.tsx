import { useState } from 'react'
import { DemoPrompt, DemoStage } from '../../demo-kit'
import { CandleBurnSession } from './index'

export default function Demo() {
  const [lit, setLit] = useState(true)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 64 }}>
      <CandleBurnSession minutes={3} height={40} onLitChange={setLit} style={{ width: 440, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Still up? Write by candlelight…" style={{ width: '100%' }} />
      </CandleBurnSession>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>
        {lit ? 'Swipe past the flame to blow it out.' : 'Click the wick to light it again.'}
      </div>
    </DemoStage>
  )
}
