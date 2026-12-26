import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { HighFiveHandsMeet } from './index'

const face = (background: string): CSSProperties => ({ width: 78, height: 78, borderRadius: '50%', background, display: 'grid', placeItems: 'center', fontWeight: 750, fontSize: 24, color: '#fff' })

export default function Demo() {
  const [n, setN] = useState(0)
  const [claps, setClaps] = useState(0)
  return (
    <DemoStage style={{ gap: 40 }}>
      <HighFiveHandsMeet
        praise={n}
        onClap={() => setClaps((c) => c + 1)}
        giver={<div style={face('linear-gradient(145deg,#5a9bff,#4459d8)')}>AM</div>}
        receiver={<div style={face('linear-gradient(145deg,#ff8a7a,#d8436f)')}>RO</div>}
        style={{ width: 470, maxWidth: '100%', marginTop: 40 }}
      />
      <div style={{ textAlign: 'center' }}>
        <DemoButton onClick={() => setN(n + 1)}>Praise Robin</DemoButton>
        <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 10 }}>{claps ? `${claps} high five${claps > 1 ? 's' : ''}` : 'Amina liked what Robin shipped'}</div>
      </div>
    </DemoStage>
  )
}
