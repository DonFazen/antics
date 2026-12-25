import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CounterOdometerRoll } from './index'

const START = 97

export default function Demo() {
  const [count, setCount] = useState(START)
  const quiet = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '18px 28px 22px',
          width: 300,
          maxWidth: '100%',
          boxSizing: 'border-box',
          textAlign: 'center',
        }}
      >
        <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 6 }}>Happy customers</div>
        <CounterOdometerRoll value={count} milestone={100} digits={3} style={{ fontSize: 64, fontWeight: 700, letterSpacing: '0.02em' }} />
        <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 6 }}>
          {100 - (count % 100)} to go until {(Math.floor(count / 100) + 1) * 100}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => setCount(count + 1)}>+1</DemoButton>
        <DemoButton style={quiet} onClick={() => setCount(count + 25)}>
          +25
        </DemoButton>
        <DemoButton style={quiet} onClick={() => setCount(START)}>
          Reset
        </DemoButton>
      </div>
    </DemoStage>
  )
}
