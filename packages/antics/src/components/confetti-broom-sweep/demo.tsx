import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ConfettiBroomSweep } from './index'

export default function Demo() {
  const [round, setRound] = useState(0)
  const [clean, setClean] = useState(false)
  return (
    <DemoStage>
      <ConfettiBroomSweep key={round} onClean={() => setClean(true)}>
        <DemoCard title="1 January, 11:40" style={{ width: 340, minHeight: 170 }}>
          {clean ? 'Spotless. As if nothing happened.' : 'It was a good party. Somebody has to clean up.'}
        </DemoCard>
      </ConfettiBroomSweep>
      <div style={{ height: 38 }}>
        {clean && <DemoButton onClick={() => (setClean(false), setRound(round + 1))}>Party again</DemoButton>}
      </div>
    </DemoStage>
  )
}
