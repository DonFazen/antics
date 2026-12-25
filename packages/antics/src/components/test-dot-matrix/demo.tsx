import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { TestDotMatrix } from './index'

const FILES = ['cart', 'checkout', 'coupons', 'auth', 'search', 'profile']
const CASES = ['renders', 'handles empty input', 'validates', 'retries on 503', 'is keyboard reachable', 'rounds totals']
const TOTAL = 96
const NAMES = Array.from({ length: TOTAL }, (_, i) => `${FILES[i % 6]}.test.ts › ${CASES[(i * 7 + (i >> 3)) % 6]}`)
const FAILS = [22, 57, 58]

export default function Demo() {
  const [run, setRun] = useState(0)
  const [results, setResults] = useState<(string | null)[]>([])
  const [done, setDone] = useState(false)

  // A fake test run: four workers report out of order for about 9 s, then the summary shows for 3 s.
  useEffect(() => {
    setResults([])
    setDone(false)
    const timers: ReturnType<typeof setTimeout>[] = []
    for (let i = 0; i < TOTAL; i++) {
      const at = 400 + (i / TOTAL) * 8200 + Math.random() * 900
      timers.push(
        setTimeout(() => {
          setResults((list) => {
            const next = list.slice()
            next[i] = FAILS.includes(i) ? 'fail' : 'pass'
            return next
          })
        }, at),
      )
    }
    timers.push(setTimeout(() => setDone(true), 9800))
    timers.push(setTimeout(() => setRun((r) => r + 1), 12800))
    return () => timers.forEach(clearTimeout)
  }, [run])

  const reported = results.filter(Boolean).length
  return (
    <DemoStage>
      <DemoCard title="npm test" style={{ width: 300 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
          <span>{done ? 'Finished in 9.4 s' : 'Sweep across the dots'}</span>
          <span style={{ color: 'var(--fg)', fontVariantNumeric: 'tabular-nums' }}>
            {done ? TOTAL : reported}/{TOTAL}
          </span>
        </div>
        <div style={{ minHeight: 84 }}>
          <TestDotMatrix total={TOTAL} results={results} names={NAMES} done={done}>
            <span style={{ color: 'var(--fg)' }}>
              <b style={{ color: '#4cc38a' }}>93 passed</b>, <b style={{ color: '#ff6b6b' }}>3 failed</b>: auth.test.ts
              (1), search.test.ts (2)
            </span>
          </TestDotMatrix>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
