import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { AgentAntTrail } from './index'

/** A fake agent run: seconds at which each real tool call starts. */
const CALLS: [number, string][] = [
  [0.3, 'read checkout.test.ts'],
  [1.5, 'grep "retryPayment"'],
  [2.6, 'read payment/retry.ts'],
  [4.1, 'run npm test checkout'],
  [5.6, 'edit payment/retry.ts'],
  [6.9, 'run npm test checkout'],
  [8.2, 'git diff'],
]
const DONE_AT = 10.5
const RESTART_AT = 13.5

export default function Demo() {
  const [run, setRun] = useState(0)
  const [calls, setCalls] = useState<string[]>([])
  const [done, setDone] = useState(false)

  useEffect(() => {
    setCalls([])
    setDone(false)
    const timers = CALLS.map(([at, text]) => setTimeout(() => setCalls((list) => [...list, text]), at * 1000))
    timers.push(setTimeout(() => setDone(true), DONE_AT * 1000))
    timers.push(setTimeout(() => setRun((r) => r + 1), RESTART_AT * 1000))
    return () => timers.forEach(clearTimeout)
  }, [run])

  return (
    <DemoStage>
      <DemoCard title="Agent: fix the flaky checkout test" style={{ width: 460 }}>
        <div style={{ marginBottom: 6 }}>
          {done ? 'Done in 7 tool calls.' : 'Each ant is one real tool call. Click the trail to drop a pebble.'}
        </div>
        <div style={{ minHeight: 96 }}>
          <AgentAntTrail calls={calls} done={done}>
            <span style={{ color: 'var(--fg)' }}>
              The retry helper reused one idempotency key for every attempt. Each retry now gets its own key and the
              checkout test passes 50 runs in a row.
            </span>
          </AgentAntTrail>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
