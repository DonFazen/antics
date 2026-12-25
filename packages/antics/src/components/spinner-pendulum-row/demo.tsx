import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SpinnerPendulumRow } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(false)

  // A fake report build: waits 8 s, shows the result for 2 s, then starts over.
  useEffect(() => {
    setDone(false)
    const finish = setTimeout(() => setDone(true), 8000)
    const again = setTimeout(() => setRun((r) => r + 1), 10000)
    return () => {
      clearTimeout(finish)
      clearTimeout(again)
    }
  }, [run])

  return (
    <DemoStage>
      <DemoCard title="Crunching the quarterly numbers" style={{ width: 340, textAlign: 'center' }}>
        <div style={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SpinnerPendulumRow size={200} done={done}>
            <div>
              <div style={{ fontSize: 30, lineHeight: 1, color: 'var(--accent)' }}>✓</div>
              <div style={{ marginTop: 10, color: 'var(--fg)' }}>Report ready: 42 pages</div>
            </div>
          </SpinnerPendulumRow>
        </div>
        {done ? 'Done. Starting over in a moment.' : 'Pull a ball back and let it go.'}
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
