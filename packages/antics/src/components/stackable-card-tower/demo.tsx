import { useState } from 'react'
import { DemoButton } from '../../demo-kit'
import { StackableCardTower } from './index'

const CARDS = [
  ['☀️', 'Solar', '#ffb52e'],
  ['🌊', 'Tidal', '#2f9bff'],
  ['🌬️', 'Wind', '#26bfa5'],
  ['🔥', 'Heat', '#ff6048'],
  ['🔋', 'Store', '#8f6bff'],
  ['🌲', 'Wood', '#4faf46'],
]

export default function Demo() {
  const [levels, setLevels] = useState(1)
  const [reset, setReset] = useState(0)
  return (
    <div style={{ position: 'relative', width: '100%', height: 380 }}>
      <div style={{ position: 'absolute', zIndex: 1, top: 18, left: 20, right: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--fg)' }}>Energy mix</div>
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>{levels > 1 ? `Tower: ${levels} cards high` : 'Build a tower'}</div>
        </div>
        <DemoButton onClick={() => setReset((n) => n + 1)} style={{ pointerEvents: 'auto', background: 'var(--panel-2)', color: 'var(--fg)', border: '1px solid var(--border)' }}>
          Tidy up
        </DemoButton>
      </div>
      <StackableCardTower resetKey={reset} onTower={setLevels} style={{ height: '100%' }}>
        {CARDS.map(([icon, name, color]) => (
          <div
            key={name}
            style={{
              width: 96,
              height: 50,
              boxSizing: 'border-box',
              borderRadius: 9,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '0 11px',
              fontWeight: 700,
              fontSize: 14,
              color: '#fff',
              textShadow: '0 1px 1px #0005',
              background: `linear-gradient(170deg,color-mix(in srgb,${color},#fff 22%),${color} 50%,color-mix(in srgb,${color},#000 18%))`,
              boxShadow: 'inset 0 1.5px 0 #fff6,inset 0 -3px 0 #0003',
            }}
          >
            <span style={{ fontSize: 20 }}>{icon}</span>
            {name}
          </div>
        ))}
      </StackableCardTower>
    </div>
  )
}
