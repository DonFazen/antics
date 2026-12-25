import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { QueueLineShuffle } from './index'

const START = { position: 12, total: 31 }

export default function Demo() {
  const [run, setRun] = useState(0)
  const [queue, setQueue] = useState(START)

  // A fake waiting room: the line moves every 0.8 s or so, people keep joining at the back,
  // you get in after about 10 s and the loop restarts 3 s later.
  useEffect(() => {
    let q = START
    let rest = 0
    setQueue(q)
    const id = setInterval(() => {
      if (q.position < 1) {
        if (++rest > 3) setRun((r) => r + 1)
        return
      }
      const step = Math.random() < 0.2 ? 2 : 1
      q = { position: Math.max(0, q.position - step), total: q.total - step + (Math.random() < 0.4 ? 1 : 0) }
      setQueue(q)
    }, 850)
    return () => clearInterval(id)
  }, [run])

  const admitted = queue.position < 1
  return (
    <DemoStage>
      <DemoCard title="Ticket sale waiting room" style={{ width: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span>{admitted ? 'It is your turn.' : 'Click your dot while you wait'}</span>
          {!admitted && (
            <span style={{ color: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>
              {queue.position} of {queue.total}
            </span>
          )}
        </div>
        <div style={{ minHeight: 50 }}>
          <QueueLineShuffle position={queue.position} total={queue.total}>
            <DemoButton>Choose your seats</DemoButton>
          </QueueLineShuffle>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
