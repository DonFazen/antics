import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { AvatarPartyHat } from './index'

export default function Demo() {
  const [on, setOn] = useState(true)
  return (
    <DemoStage>
      <div
        style={{
          width: 560,
          maxWidth: '100%',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          padding: '26px 28px',
          marginTop: 70,
          background: 'var(--panel-2)',
          border: '1px solid var(--border)',
          borderRadius: 18,
        }}
      >
        <AvatarPartyHat onHat={setOn} style={{ flex: 'none' }}>
          <div style={{ width: 92, height: 92, borderRadius: '50%', background: 'linear-gradient(145deg,#ffb385,#e4577e)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 32, fontWeight: 750 }}>IK</div>
        </AvatarPartyHat>
        <div>
          <div style={{ fontWeight: 700, fontSize: 19 }}>Happy birthday, Ines</div>
          <div style={{ color: 'var(--muted)', fontSize: 14 }}>{on ? 'Dressed for the occasion' : 'Hey, my hat!'}</div>
        </div>
      </div>
    </DemoStage>
  )
}
