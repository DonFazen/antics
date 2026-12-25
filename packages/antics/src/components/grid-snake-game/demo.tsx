import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { GridSnakeGame } from './index'

const COLS = 22
// A fixed, believable activity pattern: quieter weekends, a busy spell in the middle.
const LEVELS = Array.from({ length: COLS * 7 }, (_, i) => {
  const day = i % 7
  const v = (Math.sin(i * 12.9898) * 43758.5453) % 1
  const n = Math.abs(v) * (day === 0 || day === 6 ? 0.5 : 1) * (1 + Math.sin(i / 25))
  return n > 1.1 ? 4 : n > 0.75 ? 3 : n > 0.45 ? 2 : n > 0.2 ? 1 : 0
})
const SHADE = ['var(--panel-2)', 'rgba(74,222,128,.28)', 'rgba(74,222,128,.5)', 'rgba(74,222,128,.75)', 'rgb(74,222,128)']

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ paddingTop: 44 }}>
      <GridSnakeGame open={open} onOpenChange={setOpen} style={{ maxWidth: '100%' }}>
        <div style={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--fg)', padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
            <span style={{ fontWeight: 600 }}>Activity</span>
            <span style={{ flex: 1 }} />
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>312 in the last 22 weeks</span>
          </div>
          <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 14px)', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0, 14px)', gap: 3, width: 371, maxWidth: '100%' }}>
            {LEVELS.map((level, i) => (
              <div key={i} data-cell="" style={{ borderRadius: 3, background: SHADE[level], border: '1px solid rgba(128,140,160,.12)', boxSizing: 'border-box' }} />
            ))}
          </div>
        </div>
      </GridSnakeGame>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>
          Type <b style={{ color: 'var(--fg)', letterSpacing: 2 }}>snake</b> or
        </span>
        <DemoButton
          onClick={() => setOpen((v) => !v)}
          style={{ padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          {open ? 'Stop the game' : 'Play snake'}
        </DemoButton>
        <span>{open ? 'Steer with the arrow keys' : 'then steer with the arrow keys'}</span>
      </div>
    </DemoStage>
  )
}
