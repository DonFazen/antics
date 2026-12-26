import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { OrderBoxTapeSeal } from './index'

export default function Demo() {
  const [placed, setPlaced] = useState(false)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 26 }}>
      <div style={{ width: 380, maxWidth: '100%', boxSizing: 'border-box', padding: '72px 20px 14px', borderRadius: 18, background: 'var(--panel-2)', border: '1px solid var(--border)', textAlign: 'center' }}>
        <OrderBoxTapeSeal sealed={placed} label="Order 1042" />
        <div style={{ fontWeight: 700, fontSize: 17, marginTop: 16 }}>{placed ? 'It is on its way' : 'Three things in your box'}</div>
        <div style={{ marginTop: 12 }}>
          <DemoButton onClick={() => setPlaced(!placed)}>{placed ? 'Pack another' : 'Place order'}</DemoButton>
        </div>
      </div>
    </DemoStage>
  )
}
