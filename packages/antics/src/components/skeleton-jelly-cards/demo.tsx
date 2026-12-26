import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { SkeletonJellyCards } from './index'

const POSTS = [
  ['#ffb454', 'Clay workshop', 'Saturday, 10:00 at the Old Dairy', '6 places left'],
  ['#6ea8fe', 'Night swim', 'Tuesday, 20:30 at Quay Pool', '12 places left'],
  ['#7fe0c3', 'Bread for beginners', 'Friday, 18:00 at Mill Kitchen', '2 places left'],
  ['#ff7a90', 'Lino printing', 'Sunday, 14:00 at Press House', '9 places left'],
]
const FIRST = 9 // seconds before the first card arrives, then one every three

export default function Demo() {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v > 26 ? 0 : v + 1)), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <DemoStage style={{ gap: 12, padding: 16 }}>
      <div style={{ width: 460, maxWidth: '100%', height: 286, overflow: 'auto', boxSizing: 'border-box', padding: '14px 40px' }}>
        <SkeletonJellyCards ready={POSTS.map((_, i) => t >= FIRST + i * 3)} label="Loading classes">
          {POSTS.map(([color, name, when, left]) => (
            <div
              key={name}
              style={{
                display: 'flex',
                gap: 14,
                alignItems: 'center',
                height: 78,
                boxSizing: 'border-box',
                padding: 12,
                borderRadius: 14,
                background: 'var(--panel)',
                border: '1px solid var(--border)',
                fontSize: 13,
                color: 'var(--muted)',
              }}
            >
              <span style={{ width: 46, height: 46, borderRadius: 12, background: color, flex: 'none' }} />
              <span>
                <b style={{ fontSize: 15, color: 'var(--fg)' }}>{name}</b>
                <br />
                {when}
                <br />
                {left}
              </span>
            </div>
          ))}
        </SkeletonJellyCards>
      </div>
      <DemoButton onClick={() => setT(0)}>Load again</DemoButton>
    </DemoStage>
  )
}
