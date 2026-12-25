import { useEffect, useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ThinkingVerbReel } from './index'

/** A fake assistant turn: seconds at which each real status event arrives. */
const STEPS: [number, string | undefined][] = [
  [0, undefined],
  [5.5, 'Searching the web'],
  [7.2, 'Reading 6 sources'],
  [8.9, 'Drafting an itinerary'],
]
const ANSWER_AT = 10.6
const RESTART_AT = 13.6

const bubble: CSSProperties = {
  padding: '10px 14px',
  borderRadius: 14,
  border: '1px solid var(--border)',
  fontSize: 15,
  lineHeight: 1.5,
}

export default function Demo() {
  const [run, setRun] = useState(0)
  const [status, setStatus] = useState<string | undefined>()
  const [done, setDone] = useState(false)

  useEffect(() => {
    setStatus(undefined)
    setDone(false)
    const timers = STEPS.map(([at, text]) => setTimeout(() => setStatus(text), at * 1000))
    timers.push(setTimeout(() => setDone(true), ANSWER_AT * 1000))
    timers.push(setTimeout(() => setRun((r) => r + 1), RESTART_AT * 1000))
    return () => timers.forEach(clearTimeout)
  }, [run])

  return (
    <DemoStage>
      <div style={{ width: 440, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ ...bubble, alignSelf: 'flex-end', background: 'var(--panel-2)', color: 'var(--fg)' }}>
          Plan me three days in Lisbon
        </div>
        <div style={{ ...bubble, alignSelf: 'flex-start', minHeight: 24, background: 'var(--panel)', color: done ? 'var(--fg)' : 'var(--muted)' }}>
          <ThinkingVerbReel status={status} done={done} />
          {done && 'Day one: ride tram 28 up to Alfama, then custard tarts in Belém…'}
        </div>
        <div style={{ color: 'var(--muted)', fontSize: 13 }}>
          {done
            ? 'First token: the reel is gone.'
            : status
              ? 'A real step arrived, so the reel is locked on it.'
              : 'No real status yet. Pull or click the word to spin it.'}
        </div>
      </div>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
