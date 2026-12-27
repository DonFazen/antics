import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { DarumaEyeGoal } from './index'

const NOTE = ['Set the goal: paint the first eye.', 'Goal set. Paint the other eye when you get there.', 'You did it!']

export default function Demo() {
  const [eyes, setEyes] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 34 }}>
      <DarumaEyeGoal onEyes={setEyes} style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Run a half marathon" style={{ width: '100%' }}>
          <div aria-live="polite">{NOTE[eyes]}</div>
          <div style={{ marginTop: 14, height: 8, borderRadius: 4, background: 'var(--panel-2)' }}>
            <div style={{ width: `${[4, 55, 100][eyes]}%`, height: '100%', borderRadius: 4, background: 'var(--accent)', transition: 'width .5s' }} />
          </div>
        </DemoCard>
      </DarumaEyeGoal>
    </DemoStage>
  )
}
