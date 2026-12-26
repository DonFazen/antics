import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ProgressDominoLine } from './index'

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
  const [value, restart] = useProgress(30, 0.3)
  const done = value >= 1
  return (
    <DemoStage>
      <DemoCard title="Importing your contacts" style={{ width: 500 }}>
        <div style={{ minHeight: 150, display: 'grid', alignItems: 'center' }}>
          <ProgressDominoLine value={value} label="Importing your contacts">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--fg)' }}>862 contacts imported</div>
              <div style={{ marginTop: 6 }}>3 duplicates merged</div>
            </div>
          </ProgressDominoLine>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Finished' : `Importing, ${Math.round(value * 100)}%`}</span>
          <DemoButton onClick={restart}>Restart</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
