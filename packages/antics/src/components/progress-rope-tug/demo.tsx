import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ProgressRopeTug } from './index'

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
      <DemoCard title="Installing the update" style={{ width: 460 }}>
        <div style={{ minHeight: 180, display: 'grid', alignItems: 'center' }}>
          <ProgressRopeTug value={value} label="Installing the update">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--fg)' }}>You are up to date</div>
              <div style={{ marginTop: 6 }}>Version 6.2, installed just now</div>
            </div>
          </ProgressRopeTug>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Finished' : `Installing, ${Math.round(value * 100)}%`}</span>
          <DemoButton onClick={restart}>Restart</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
