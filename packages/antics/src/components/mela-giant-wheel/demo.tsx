import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MelaGiantWheel } from './index'

export default function Demo() {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => setNarrow(innerWidth < 640), [])
  return (
    <DemoStage style={{ padding: '20px 24px' }}>
      <MelaGiantWheel size={narrow ? 150 : 268} style={{ width: '100%', maxWidth: 620, minHeight: 320, borderBottom: '2px solid var(--border)', display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ maxWidth: narrow ? 'calc(100% - 172px)' : 'calc(100% - 320px)' }}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>The mela is in town</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, margin: '8px 0 16px' }}>Rides, bangles and hot jalebi until late.</div>
          <DemoButton>Get tickets</DemoButton>
        </div>
      </MelaGiantWheel>
    </DemoStage>
  )
}
