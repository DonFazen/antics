import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { DownloadBucketCatch } from './index'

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
    <DemoStage style={{ padding: 14 }}>
      <DemoCard title="annual-report.pdf" style={{ width: 440 }}>
        <div style={{ minHeight: 216, display: 'grid', alignItems: 'center' }}>
          <DownloadBucketCatch value={value} label="Downloading annual-report.pdf">
            <div style={{ textAlign: 'center' }}>
              <DemoButton style={{ fontSize: 17, padding: '14px 26px' }}>Open annual-report.pdf</DemoButton>
              <div style={{ marginTop: 10 }}>12.4 MB, saved to Downloads</div>
            </div>
          </DownloadBucketCatch>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Download complete' : `Downloading, ${Math.round(value * 100)}%`}</span>
          <DemoButton onClick={restart}>Restart</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
