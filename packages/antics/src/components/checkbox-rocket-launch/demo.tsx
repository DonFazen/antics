import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { CheckboxRocketLaunch } from './index'

const TASKS = ['Fix the login page', 'Reply to Priya', 'Book the train']

export default function Demo() {
  const [done, setDone] = useState([false, false, false])
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 30 }}>
      <CheckboxRocketLaunch style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard title="Ready for launch" style={{ width: '100%' }}>
          {TASKS.map((task, i) => (
            <label key={task} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '6px 0', cursor: 'pointer', color: done[i] ? 'var(--muted)' : 'var(--fg)', fontSize: 15 }}>
              <input type="checkbox" checked={done[i]} onChange={() => setDone(done.map((v, j) => (j === i ? !v : v)))} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />
              <span style={{ textDecoration: done[i] ? 'line-through' : 'none' }}>{task}</span>
            </label>
          ))}
        </DemoCard>
      </CheckboxRocketLaunch>
    </DemoStage>
  )
}
