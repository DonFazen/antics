import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ScratchCardReveal } from './index'

const PRIZES = ['20% off', 'Free month', '500 credits', 'Dark mode+', 'Extra seat']
const GAP = 16

export default function Demo() {
  const [card, setCard] = useState(0)
  const [won, setWon] = useState<string[]>([])
  const [shown, setShown] = useState(false)
  const prize = PRIZES[card % PRIZES.length]
  const panel = { background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', color: 'var(--fg)' }

  return (
    <DemoStage style={{ gap: GAP }}>
      <ScratchCardReveal
        resetKey={card}
        revealed={shown}
        ledge={GAP}
        onReveal={() => setWon((w) => [...w, prize])}
        style={{ width: 340, maxWidth: '100%' }}
      >
        <div style={{ ...panel, height: 124, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>You won</div>
          <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--accent)' }}>{prize}</div>
        </div>
      </ScratchCardReveal>
      <div
        style={{ ...panel, width: 340, maxWidth: '100%', boxSizing: 'border-box', padding: '10px 12px 10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}
      >
        <span style={{ flex: 1, minWidth: 0, color: 'var(--muted)', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {won.length ? `Won so far: ${won.slice(-2).join(', ')}` : 'No wins yet'}
        </span>
        <DemoButton
          style={{ padding: '7px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
          onClick={() => setShown(true)}
        >
          Reveal
        </DemoButton>
        <DemoButton
          style={{ padding: '7px 12px' }}
          onClick={() => {
            setShown(false)
            setCard(card + 1)
          }}
        >
          New card
        </DemoButton>
      </div>
    </DemoStage>
  )
}
