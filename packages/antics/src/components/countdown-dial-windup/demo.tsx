import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CountdownDialWindup } from './index'

const SPAN = 30_000

export default function Demo() {
  const [target, setTarget] = useState(() => Date.now() + 24_000)
  const [open, setOpen] = useState(false)

  // Show the launch for a few seconds, then count down to the next one.
  useEffect(() => {
    if (!open) return
    const id = setTimeout(() => again(SPAN), 6000)
    return () => clearTimeout(id)
  }, [open])
  const again = (ms: number) => {
    setOpen(false)
    setTarget(Date.now() + ms)
  }
  return (
    <DemoStage style={{ padding: 12, gap: 12 }}>
      <div style={{ fontWeight: 700, color: 'var(--fg)' }}>{open ? 'Tickets are on sale' : 'Tickets go on sale soon'}</div>
      <div style={{ minHeight: 248, display: 'grid', placeItems: 'center' }}>
        <CountdownDialWindup target={target} start={target - SPAN} onZero={() => setOpen(true)}>
          <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
            <DemoButton style={{ fontSize: 18, padding: '14px 28px' }}>Buy tickets</DemoButton>
            <div style={{ marginTop: 10 }}>Harbour Sessions, 14 June</div>
          </div>
        </CountdownDialWindup>
      </div>
      <DemoButton onClick={() => again(open ? SPAN : 3000)} style={{ padding: '6px 14px' }}>
        {open ? 'Count down again' : 'Skip to the last 3 seconds'}
      </DemoButton>
    </DemoStage>
  )
}
