import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { BudBloomCheckbox } from './index'

const tasks = ['Water the seedlings', 'Repot the basil', 'Sow the sweet peas', 'Mend the trellis', 'Order more compost']

export default function Demo() {
  const [done, setDone] = useState([true, false, true, false, false])
  return (
    <DemoStage>
      <BudBloomCheckbox style={{ width: 320, maxWidth: '100%' }}>
        <div
          style={{
            padding: '14px 18px 10px',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--fg)',
            fontSize: 14,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 12 }}>Saturday in the garden</div>
          {tasks.map((task, i) => (
            <label key={task} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 40, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={done[i]}
                onChange={(e) => setDone(done.map((d, j) => (j === i ? e.target.checked : d)))}
                style={{ width: 16, height: 16, margin: 0, accentColor: 'var(--accent)' }}
              />
              <span style={{ color: done[i] ? 'var(--muted)' : 'var(--fg)', textDecoration: done[i] ? 'line-through' : 'none' }}>
                {task}
              </span>
            </label>
          ))}
        </div>
      </BudBloomCheckbox>
    </DemoStage>
  )
}
