import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { SakuraPetalCatch } from './index'

export default function Demo() {
  const [caught, setCaught] = useState(3)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 48 }}>
      <SakuraPetalCatch onCatch={setCaught} onFull={() => setTimeout(() => setCaught(0), 1100)}>
        <DemoCard title="Hanami picnic" style={{ width: 'min(340px, 78vw)' }}>
          <p style={{ margin: 0 }}>
            Blankets out by noon, under the big tree by the river. Petals pressed so far: {caught} of 12. Slow hands catch
            more.
          </p>
        </DemoCard>
      </SakuraPetalCatch>
    </DemoStage>
  )
}
