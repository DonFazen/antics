import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ProgressTrackRunner } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(0)

  // A fake install: uneven steps for about 8 s, a short pause at 100%, then again.
  useEffect(() => {
    let v = 0
    let rest = 0
    setValue(0)
    const id = setInterval(() => {
      if (v >= 1) {
        if (++rest > 16) setRun((r) => r + 1)
        return
      }
      v = Math.min(1, v + 0.004 + Math.random() * 0.017)
      setValue(v)
    }, 100)
    return () => clearInterval(id)
  }, [run])

  const done = value >= 1
  return (
    <DemoStage>
      <DemoCard title="Installing update 4.2" style={{ width: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>{done ? 'Installed. Restarting soon.' : 'Click the bar to jump the hurdles'}</span>
          <span style={{ color: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>{Math.round(value * 100)}%</span>
        </div>
        <ProgressTrackRunner value={value} height={12} label="Installing update 4.2" style={{ marginTop: 52 }} />
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
