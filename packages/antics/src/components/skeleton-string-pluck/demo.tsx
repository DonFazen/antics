import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SkeletonStringPluck } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(false)
  const [sound, setSound] = useState(false)

  // A fake fetch: 8 s of skeleton, 3 s of content, then again.
  useEffect(() => {
    setDone(false)
    const finish = setTimeout(() => setDone(true), 8000)
    const again = setTimeout(() => setRun((r) => r + 1), 11000)
    return () => {
      clearTimeout(finish)
      clearTimeout(again)
    }
  }, [run])

  return (
    <DemoStage>
      <DemoCard style={{ width: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: done ? 'var(--accent)' : 'rgba(128,140,165,.32)',
            }}
          />
          <div>
            <div style={{ color: 'var(--fg)', fontWeight: 600 }}>{done ? 'Mira Okafor' : 'Loading post…'}</div>
            <div style={{ fontSize: 13 }}>{done ? '2 minutes ago' : 'Strum the lines while you wait'}</div>
          </div>
        </div>
        <div style={{ minHeight: 100 }}>
          <SkeletonStringPluck done={done} sound={sound} lines={[0.95, 1, 0.88, 0.72, 0.45]}>
            <span style={{ color: 'var(--fg)' }}>
              Tuned the old guitar this morning and it finally holds a note. Turns out the trick was new strings and a
              little patience. Recording something tonight.
            </span>
          </SkeletonStringPluck>
        </div>
      </DemoCard>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
        <DemoButton
          aria-pressed={sound}
          onClick={() => setSound((on) => !on)}
          style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          Sound: {sound ? 'on' : 'off'}
        </DemoButton>
      </div>
    </DemoStage>
  )
}
