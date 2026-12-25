import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { WaitPuttStrip } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(0)

  // A fake export: uneven progress for about 11 s, the result for 3 s, then again.
  useEffect(() => {
    let v = 0
    let rest = 0
    setValue(0)
    const id = setInterval(() => {
      if (v >= 1) {
        if (++rest > 12) setRun((r) => r + 1)
        return
      }
      v = Math.min(1, v + 0.004 + Math.random() * 0.036)
      setValue(v)
    }, 250)
    return () => clearInterval(id)
  }, [run])

  const done = value >= 1
  return (
    <DemoStage>
      <DemoCard title={done ? 'Export ready' : 'Exporting trailer-final.mp4'} style={{ width: 460 }}>
        <div style={{ marginBottom: 12 }}>
          {done ? 'The green is gone the moment the job is.' : 'The hole is the real percentage. Drag back and let go.'}
        </div>
        <div style={{ minHeight: 92 }}>
          {/* The game is opt-in; the demo opens it so there is something to play straight away. */}
          <WaitPuttStrip value={value} label="Exporting trailer-final.mp4" defaultOpen>
            <DemoButton>Download (48 MB)</DemoButton>
          </WaitPuttStrip>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
