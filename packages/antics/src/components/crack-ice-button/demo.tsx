import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CrackIceButton } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 80, minHeight: 370 }}>
      <CrackIceButton icicles={26}>
        <DemoButton onClick={() => setN((v) => v + 1)} style={{ padding: '18px 46px', fontSize: 18, borderRadius: 14 }}>
          Add to basket
        </DemoButton>
      </CrackIceButton>
      <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 26 }}>{n ? `${n} in your basket` : 'Winter sale, frozen prices'}</div>
    </DemoStage>
  )
}
