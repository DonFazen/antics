import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { EmptyCartRoller } from './index'

export default function Demo() {
  const [got, setGot] = useState<string[]>([])
  const [round, setRound] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, padding: '18px 16px' }}>
      <EmptyCartRoller resetKey={round} onAdd={(i) => setGot((g) => [...g, i.name])} style={{ width: '100%', maxWidth: 640 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 52 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 21, fontWeight: 700 }}>{got.length ? `${got.length} in your cart` : 'Your cart is empty'}</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 3 }}>{got.length ? got.join(', ') : 'These go well with most kitchens.'}</div>
          </div>
          {got.length > 0 && (
            <DemoButton
              onClick={() => {
                setGot([])
                setRound(round + 1)
              }}
            >
              Empty it
            </DemoButton>
          )}
        </div>
      </EmptyCartRoller>
    </DemoStage>
  )
}
