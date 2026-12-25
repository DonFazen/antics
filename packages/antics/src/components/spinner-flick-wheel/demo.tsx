import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SpinnerFlickWheel } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(false)

  // A fake sync: waits 8 s, shows the result for 2 s, then starts over.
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
      <DemoCard title="Syncing your library" style={{ width: 320, textAlign: 'center' }}>
        <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SpinnerFlickWheel size={84} done={done}>
            <div>
              <div style={{ fontSize: 30, lineHeight: 1, color: 'var(--accent)' }}>✓</div>
              <div style={{ marginTop: 10, color: 'var(--fg)' }}>128 items are up to date</div>
            </div>
          </SpinnerFlickWheel>
        </div>
        {done ? 'Done. Starting over in a moment.' : 'Bored? Give the spinner a flick.'}
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
