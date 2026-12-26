import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { UploadRocketClimb } from './index'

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
  const [value, restart] = useProgress(28, 0.3)
  const done = value >= 1
  return (
    <DemoStage style={{ padding: 12 }}>
      <DemoCard style={{ width: 380, padding: 12 }}>
        <div style={{ minHeight: 282, display: 'grid', alignItems: 'center' }}>
          <UploadRocketClimb value={value} label="Uploading trailer.mp4">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--fg)' }}>trailer.mp4</div>
              <div style={{ marginTop: 6 }}>84 MB, uploaded</div>
            </div>
          </UploadRocketClimb>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Upload complete' : `Uploading trailer.mp4, ${Math.round(value * 100)}%`}</span>
          <DemoButton onClick={restart}>Restart</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
