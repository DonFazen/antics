import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { TaskRowCrumpleToss } from './index'

const TASKS = ['Water the ferns', 'Send the invoice', 'Pick a paint colour', 'Call the plumber']

export default function Demo() {
  const [tasks, setTasks] = useState(TASKS)
  const [done, setDone] = useState(0)
  return (
    <DemoStage>
      <TaskRowCrumpleToss onToss={(row) => setTasks((t) => t.filter((x) => x !== row.textContent))} onLand={() => setDone((n) => n + 1)} style={{ width: 480, maxWidth: '100%' }}>
        <div style={{ display: 'flex', gap: 22, alignItems: 'center' }}>
          <DemoCard title="Today" style={{ flex: 1, minWidth: 0, width: 'auto', height: 232 }}>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {tasks.map((task) => (
                <li key={task} style={{ boxSizing: 'border-box', padding: '9px 4px', borderTop: '1px solid var(--border)', color: 'var(--fg)', fontSize: 15 }}>
                  <label style={{ display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="checkbox" style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
                    {task}
                  </label>
                </li>
              ))}
            </ul>
            {!tasks.length && (
              <button type="button" onClick={() => setTasks(TASKS)} style={{ font: 'inherit', color: 'var(--accent)', background: 'none', border: 0, padding: '10px 4px', cursor: 'pointer' }}>
                All tossed. Another day?
              </button>
            )}
          </DemoCard>
          <div data-counter="" style={{ width: 92, height: 92, flex: 'none', borderRadius: '14px 14px 26px 26px', background: 'var(--panel-2)', border: '2px solid var(--border)', borderTop: '6px solid var(--accent)', boxSizing: 'border-box', display: 'grid', placeContent: 'center', textAlign: 'center', color: 'var(--muted)', fontSize: 13, lineHeight: 1.15 }}>
            <b style={{ fontSize: 28, color: 'var(--fg)' }}>{done}</b>
            Done
          </div>
        </div>
      </TaskRowCrumpleToss>
    </DemoStage>
  )
}
