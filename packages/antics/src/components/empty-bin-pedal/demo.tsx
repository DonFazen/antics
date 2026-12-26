import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { EmptyBinPedal } from './index'

export default function Demo() {
  const [count, setCount] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, padding: '16px 16px 0', justifyContent: 'flex-end' }}>
      <EmptyBinPedal count={count} height={270} style={{ width: '100%', maxWidth: 560 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{count ? `${count} items in the trash` : 'The trash is empty'}</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 3 }}>Deleted files stay here for 30 days.</div>
          </div>
          <DemoButton onClick={() => setCount(count + 3)}>Delete 3 files</DemoButton>
        </div>
      </EmptyBinPedal>
    </DemoStage>
  )
}
