import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SandcastleStackBuilder } from './index'

export default function Demo() {
  const [wave, setWave] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 28 }}>
      <SandcastleStackBuilder wave={wave} style={{ width: 520, maxWidth: '100%' }}>
        <DemoCard title="Beach days" style={{ width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Low tide is at 2:40 pm.</span>
            <DemoButton style={{ whiteSpace: 'nowrap' }} onClick={() => setWave((n) => n + 1)}>Send a wave</DemoButton>
          </div>
        </DemoCard>
      </SandcastleStackBuilder>
    </DemoStage>
  )
}
