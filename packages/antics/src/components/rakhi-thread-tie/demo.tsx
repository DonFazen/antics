import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { RakhiThreadTie } from './index'

export default function Demo() {
  const [tied, setTied] = useState(false)
  return (
    <DemoStage style={{ minHeight: 370, gap: 62, paddingTop: 84 }}>
      <RakhiThreadTie onTie={setTied}>
        <div style={{ width: 116, height: 116, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(150deg,#3b7cff,#1b2f8f)', color: '#fff', fontSize: 40, fontWeight: 700 }}>RK</div>
      </RakhiThreadTie>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700, fontSize: 18 }}>Rohan K.</div>
        <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>{tied ? 'Best brother, officially' : 'Little brother'}</div>
      </div>
    </DemoStage>
  )
}
