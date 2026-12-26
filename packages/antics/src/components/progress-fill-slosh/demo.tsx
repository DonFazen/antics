import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ProgressFillSlosh } from './index'

/** A fake job: uneven progress for about `seconds`, a pause at 100%, then again. */
function useProgress(seconds: number, first = 0.3): [number, () => void] {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(first)
  useEffect(() => {
    let v = run ? 0 : first
    let rest = 0
    setValue(v)
    const id = setInterval(() => {
      if (v >= 1) return ++rest > 8 ? setRun((r) => r + 1) : undefined
      v = Math.min(1, v + Math.random() / seconds)
      setValue(v)
    }, 500)
    return () => clearInterval(id)
  }, [run, seconds, first])
  return [value, () => setRun((r) => r + 1)]
}

export default function Demo() {
  const [value, restart] = useProgress(26, 0.3)
  const done = value >= 1
  return (
    <DemoStage>
      <DemoCard title="Backing up your photos" style={{ width: 440 }}>
        <div style={{ minHeight: 170, display: 'grid', alignItems: 'center' }}>
          <ProgressFillSlosh value={value} label="Backing up your photos">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--fg)' }}>1,204 photos safe</div>
              <div style={{ marginTop: 6 }}>Backed up just now</div>
            </div>
          </ProgressFillSlosh>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'All done' : `Copying, ${Math.round(value * 100)}%`}</span>
          <DemoButton onClick={restart}>Restart</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
