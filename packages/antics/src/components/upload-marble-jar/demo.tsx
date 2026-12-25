import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { UploadMarbleJar } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(0.3)

  // A fake upload, already under way: uneven chunks for about 8 s, a pause at 100%, then again.
  useEffect(() => {
    let v = run ? 0 : 0.3
    let rest = 0
    setValue(v)
    const id = setInterval(() => {
      if (v >= 1) {
        if (++rest > 20) setRun((r) => r + 1)
        return
      }
      v = Math.min(1, v + 0.002 + Math.random() * 0.021)
      setValue(v)
    }, 100)
    return () => clearInterval(id)
  }, [run])

  const done = value >= 1
  return (
    <DemoStage>
      <DemoCard title="Uploading trip-video.mp4" style={{ width: 340, textAlign: 'center' }}>
        <div style={{ height: 176, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 6 }}>
          <UploadMarbleJar value={value} size={96} label="Uploading trip-video.mp4">
            <div style={{ alignSelf: 'center', marginBottom: 40 }}>
              <div style={{ fontSize: 30, lineHeight: 1, color: 'var(--accent)' }}>✓</div>
              <div style={{ marginTop: 10, color: 'var(--fg)' }}>trip-video.mp4 · 84 MB</div>
            </div>
          </UploadMarbleJar>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>{done ? 'Upload complete' : 'Grab the jar and give it a shake'}</span>
          <span style={{ color: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>{Math.round(value * 100)}%</span>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
