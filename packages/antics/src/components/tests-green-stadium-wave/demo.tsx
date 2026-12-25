import { useEffect, useRef, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { TestsGreenStadiumWave } from './index'

const TOTAL = 24

export default function Demo() {
  const [passed, setPassed] = useState(TOTAL)
  const [wins, setWins] = useState(0)
  const timer = useRef(0)
  const running = passed < TOTAL

  useEffect(() => () => clearInterval(timer.current), [])

  const run = () => {
    clearInterval(timer.current)
    let n = 0
    setPassed(0)
    timer.current = window.setInterval(() => {
      n++
      setPassed(n)
      if (n >= TOTAL) {
        clearInterval(timer.current)
        setWins((w) => w + 1)
      }
    }, 55)
  }

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '16px 20px 20px',
          width: 420,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 18 }}>
          <span style={{ fontWeight: 600, flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: 14 }}>checkout.spec.ts</span>
          <span style={{ color: running ? 'var(--muted)' : '#3fcf8e', fontSize: 13 }}>
            {running ? `Running ${passed} / ${TOTAL}` : `${TOTAL} passed`}
          </span>
        </div>
        <TestsGreenStadiumWave trigger={wins} style={{ display: 'flex', justifyContent: 'space-between' }}>
          {Array.from({ length: TOTAL }, (_, i) => (
            <span
              key={i}
              title={`test ${i + 1}`}
              style={{
                width: 'min(11px,2.3vw)',
                aspectRatio: '1',
                borderRadius: '50%',
                cursor: 'pointer',
                background: i < passed ? '#3fcf8e' : 'var(--panel-2)',
                boxShadow: i < passed ? '0 0 6px rgba(63,207,142,.45)' : 'inset 0 0 0 1px var(--border)',
                transition: 'background .15s',
              }}
            />
          ))}
        </TestsGreenStadiumWave>
      </div>
      <DemoButton onClick={run}>{running ? 'Running…' : 'Run tests'}</DemoButton>
    </DemoStage>
  )
}
