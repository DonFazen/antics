import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { StorageFullSuitcase } from './index'

export default function Demo() {
  const [out, setOut] = useState<string[]>([])
  const [shut, setShut] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: '10px 16px 12px', gap: 4 }}>
      <StorageFullSuitcase
        onChange={(o) => {
          setOut(o)
          setShut(false)
        }}
        onClose={() => setShut(true)}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 14, color: 'var(--muted)', minHeight: 40 }}>
        {shut ? 'It fits.' : out.length ? 'Now close the lid.' : 'Storage is full: 14 of 10 GB.'}
        {out.length > 0 && <DemoButton>Review {out.length} to delete</DemoButton>}
      </div>
    </DemoStage>
  )
}
