import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { BonsaiPruneWidget } from './index'

export default function Demo() {
  const [done, setDone] = useState(3)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 30 }}>
      <BonsaiPruneWidget work={done} style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Today" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <span>{done} things done</span>
            <DemoButton onClick={() => setDone(done + 1)}>Finish a task</DemoButton>
          </div>
        </DemoCard>
      </BonsaiPruneWidget>
    </DemoStage>
  )
}
