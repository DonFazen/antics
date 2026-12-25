import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { DeskPlantGrowth } from './index'

const small = { padding: '6px 8px', fontSize: 13 }
const ghost = { ...small, background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }

export default function Demo() {
  const [done, setDone] = useState(5)
  const [thirsty, setThirsty] = useState(false)
  const [open, setOpen] = useState(true)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingTop: 124, paddingBottom: 18, gap: 14 }}>
      <DeskPlantGrowth
        growth={done}
        thirsty={thirsty}
        open={open}
        onOpenChange={setOpen}
        onWater={() => setThirsty(false)}
        style={{ width: 360, maxWidth: '100%' }}
      >
        <DemoCard title="This week" style={{ width: '100%' }}>
          {done} {done === 1 ? 'task' : 'tasks'} finished, a leaf for each.
        </DemoCard>
      </DeskPlantGrowth>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
        <DemoButton onClick={() => setDone((n) => (n >= 10 ? 1 : n + 1))} style={small}>
          {done >= 10 ? 'New week' : 'Finish a task'}
        </DemoButton>
        <DemoButton onClick={() => setThirsty(true)} disabled={thirsty} style={{ ...ghost, opacity: thirsty ? 0.5 : 1 }}>
          Skip two weeks
        </DemoButton>
        <DemoButton onClick={() => setOpen((v) => !v)} style={ghost}>
          {open ? 'Put away' : 'Bring back'}
        </DemoButton>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center' }}>
        {thirsty ? 'It is drooping. Click the leaves to water it.' : 'Brush the leaves, or click the pot to put it away.'}
      </div>
    </DemoStage>
  )
}
