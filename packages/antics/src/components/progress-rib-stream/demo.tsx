import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ProgressRibStream } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(0)

  // A fake upload: uneven chunks for about 8 s, a short pause at 100%, then again.
  useEffect(() => {
    let v = 0
    let rest = 0
    setValue(0)
    const id = setInterval(() => {
      if (v >= 1) {
        if (++rest > 16) setRun((r) => r + 1)
        return
      }
      v = Math.min(1, v + 0.003 + Math.random() * 0.02)
      setValue(v)
    }, 100)
    return () => clearInterval(id)
  }, [run])

  const done = value >= 1
  return (
    <DemoStage>
      <DemoCard title="Uploading holiday-photos.zip" style={{ width: 440 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>{done ? 'Upload complete' : 'Click the bar to launch a paper boat'}</span>
          <span style={{ color: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>{Math.round(value * 100)}%</span>
        </div>
        <ProgressRibStream value={value} height={16} label="Uploading holiday-photos.zip" style={{ marginTop: 34 }} />
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
