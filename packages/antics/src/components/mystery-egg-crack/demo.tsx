import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MysteryEggCrack } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 22, gap: 26 }}>
      <MysteryEggCrack resetKey={n} onHatch={() => setOpen(true)}>
        <div style={{ width: 150, padding: '14px 12px', borderRadius: 14, textAlign: 'center', background: 'linear-gradient(150deg,#fff8e0,#ffd98a)', color: '#3a2a05', boxShadow: '0 12px 30px #0006' }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>Dark mode</div>
          <div style={{ fontSize: 13 }}>is yours now</div>
        </div>
      </MysteryEggCrack>
      <DemoButton
        disabled={!open}
        onClick={() => {
          setOpen(false)
          setN(n + 1)
        }}
        style={{ opacity: open ? 1 : 0.45 }}
      >
        New egg
      </DemoButton>
    </DemoStage>
  )
}
