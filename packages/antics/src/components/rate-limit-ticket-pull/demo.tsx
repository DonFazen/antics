import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { RateLimitTicketPull } from './index'

export default function Demo() {
  const [queue, setQueue] = useState<number[]>([])
  const [serving, setServing] = useState(40)
  const drop = (n: number) => setQueue((q) => q.filter((x) => x !== n))
  return (
    <DemoStage style={{ minHeight: 380, padding: '12px 12px 10px', gap: 8 }}>
      <RateLimitTicketPull serving={serving} onTake={(n) => setQueue((q) => [...q, n])} onCancel={drop} onServe={drop} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 14, color: 'var(--muted)' }}>
        {queue.length ? `${queue.length} waiting` : 'Busy right now. Take a ticket.'}
        <DemoButton disabled={!queue.length} style={{ padding: '7px 12px', opacity: queue.length ? 1 : 0.5 }} onClick={() => setServing(Math.min(...queue))}>
          Call the next number
        </DemoButton>
      </div>
    </DemoStage>
  )
}
