import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { PullRefreshSlingshot } from './index'

const NEWS = ['Rain clears by noon', 'Bakery opens on Elm Street', 'Ferry back on time', 'Library lends out telescopes', 'Night market this Friday', 'Two foxes seen at the pond']

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 34 }}>
      <PullRefreshSlingshot onRefresh={() => new Promise<void>((done) => setTimeout(() => (setN((v) => v + 1), done()), 2200))} style={{ width: 360, maxWidth: '100%' }}>
        <DemoCard style={{ width: '100%', padding: '6px 18px' }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ padding: '10px 0', borderTop: i ? '1px solid var(--border)' : 0, color: i ? 'var(--muted)' : 'var(--fg)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span>{NEWS[(i + 600 - n) % NEWS.length]}</span>
              {!i && n > 0 && <b style={{ color: 'var(--accent)', fontSize: 12.5 }}>new</b>}
            </div>
          ))}
        </DemoCard>
      </PullRefreshSlingshot>
    </DemoStage>
  )
}
