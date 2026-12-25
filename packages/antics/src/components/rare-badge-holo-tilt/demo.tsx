import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { RareBadgeHoloTilt } from './index'

const BADGES = [
  { name: 'First steps', tier: 'Common', mark: '▲', bg: 'linear-gradient(145deg,#4a5d85,#1c2740)', size: 'low' },
  { name: 'Night owl', tier: 'Rare', mark: '◆', bg: 'linear-gradient(145deg,#6a48c4,#281a5e)', size: 'medium' },
  { name: '100 day streak', tier: 'Legendary', mark: '★', bg: 'linear-gradient(145deg,#b9801f,#5a370b)', size: 'high' },
] as const

export default function Demo() {
  const [earned, setEarned] = useState(false)

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '16px 22px 18px',
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 14 }}>Badges</div>
        <div style={{ display: 'flex', gap: 'clamp(8px,2vw,26px)' }}>
          {BADGES.map((b, i) => (
            <div key={b.name} style={{ width: 92, textAlign: 'center' }}>
              <RareBadgeHoloTilt unlocked={i < 2 || earned} intensity={b.size}>
                <div
                  style={{
                    width: 76,
                    height: 76,
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    background: b.bg,
                    border: '2px solid rgba(255,255,255,.28)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 30,
                    color: 'rgba(255,255,255,.92)',
                  }}
                >
                  {b.mark}
                </div>
              </RareBadgeHoloTilt>
              <div style={{ fontSize: 13, marginTop: 8 }}>{b.name}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{i < 2 || earned ? b.tier : 'Locked'}</div>
            </div>
          ))}
        </div>
      </div>
      <DemoButton onClick={() => setEarned(!earned)}>{earned ? 'Lock it again' : 'Unlock legendary'}</DemoButton>
    </DemoStage>
  )
}
