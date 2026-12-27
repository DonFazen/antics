import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { GoldfishScoopPoi } from './index'

export default function Demo() {
  const [count, setCount] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <div style={{ width: 520, maxWidth: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 24, background: 'var(--panel)', border: '1px solid var(--border)' }}>
        <GoldfishScoopPoi height={270} onCatch={setCount} />
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 8px 2px', fontSize: 14, color: 'var(--muted)' }}>
          <span>Summer fair, stall 12</span>
          <span aria-live="polite">{count} in the bowl</span>
        </div>
      </div>
    </DemoStage>
  )
}
