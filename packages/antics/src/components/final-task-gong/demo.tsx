import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { FinalTaskGong } from './index'

const TASKS = ['Pick a name', 'Draw the logo', 'Send it to print']

export default function Demo() {
  const [ticked, setTicked] = useState([true, true, false])
  const done = ticked.every(Boolean)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 34 }}>
      <FinalTaskGong done={done} style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard title={done ? 'All done' : 'One task left'} style={{ width: '100%' }}>
          {TASKS.map((task, i) => (
            <label key={task} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '4px 0', cursor: 'pointer', color: ticked[i] ? 'var(--muted)' : 'var(--fg)' }}>
              <input type="checkbox" checked={ticked[i]} onChange={() => setTicked(ticked.map((v, j) => (j === i ? !v : v)))} style={{ width: 17, height: 17, accentColor: 'var(--accent)' }} />
              <span style={{ textDecoration: ticked[i] ? 'line-through' : 'none' }}>{task}</span>
            </label>
          ))}
        </DemoCard>
      </FinalTaskGong>
    </DemoStage>
  )
}
