import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { GiftBoxRibbonPull } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 26, gap: 26 }}>
      <GiftBoxRibbonPull resetKey={n} onOpen={() => setOpen(true)}>
        <div style={{ width: 168, padding: '14px 12px', borderRadius: 14, textAlign: 'center', background: 'linear-gradient(150deg,#fff,#ffe9b8)', color: '#3a2a05', boxShadow: '0 12px 30px #0006' }}>
          <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1 }}>3 months</div>
          <div style={{ fontSize: 13 }}>of Studio, on us</div>
        </div>
      </GiftBoxRibbonPull>
      <DemoButton
        disabled={!open}
        onClick={() => {
          setOpen(false)
          setN(n + 1)
        }}
        style={{ opacity: open ? 1 : 0.45 }}
      >
        Wrap it again
      </DemoButton>
    </DemoStage>
  )
}
