import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { PongalPotBoilover } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(0.3)

  // A fake upload that starts part-way so the pot is already filling.
  useEffect(() => {
    let v = 0.3
    setValue(v)
    const id = setInterval(() => {
      v = Math.min(1, v + 0.004 + Math.random() * 0.02)
      setValue(v)
      if (v >= 1) clearInterval(id)
    }, 100)
    return () => clearInterval(id)
  }, [run])

  const done = value >= 1
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 28 }}>
      <PongalPotBoilover progress={value} at={0.7} style={{ width: 380, maxWidth: '100%' }}>
        <DemoCard style={{ width: '100%', paddingTop: 30 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{done ? 'Done. Stir the pot!' : 'Uploading harvest-photos.zip'}</span>
            <span style={{ color: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>{Math.round(value * 100)}%</span>
          </div>
          <div style={{ height: 8, marginTop: 10, borderRadius: 4, background: 'var(--panel-2)', overflow: 'hidden' }}>
            <div style={{ width: `${value * 100}%`, height: '100%', background: 'var(--accent)' }} />
          </div>
        </DemoCard>
      </PongalPotBoilover>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Cook again</DemoButton>
    </DemoStage>
  )
}
