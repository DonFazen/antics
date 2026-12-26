import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { AgentStepMarbleRun } from './index'

const STEPS = ['Read the brief', 'Searched 14 sources', 'Compare the prices', 'Draft the summary', 'Check the numbers']

export default function Demo() {
  const [current, setCurrent] = useState(2)
  // A fake agent: a step finishes every few seconds; the result stays up for a while.
  useEffect(() => {
    const id = setTimeout(() => setCurrent((c) => (c >= STEPS.length ? 0 : c + 1)), current >= STEPS.length ? 6000 : 5500)
    return () => clearTimeout(id)
  }, [current])
  const done = current >= STEPS.length
  return (
    <DemoStage style={{ padding: 10, gap: 10 }}>
      <DemoCard style={{ width: 380, padding: '12px 16px' }}>
        <div style={{ minHeight: 308, display: 'grid', alignItems: 'center' }}>
          <AgentStepMarbleRun steps={STEPS} current={current}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fg)' }}>Summary ready</div>
              <div style={{ marginTop: 6 }}>Fernhill is the cheapest at $212, and has the best reviews.</div>
            </div>
          </AgentStepMarbleRun>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setCurrent(done ? 0 : current + 1)} style={{ padding: '6px 14px' }}>
        {done ? 'Run again' : 'Finish this step'}
      </DemoButton>
    </DemoStage>
  )
}
