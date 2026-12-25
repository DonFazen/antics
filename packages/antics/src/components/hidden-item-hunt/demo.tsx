import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { HiddenItemHunt } from './index'

const ghost = { padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }
const TILES = [
  ['Visitors', '8,214'],
  ['Signups', '312'],
  ['Churn', '1.8%'],
]

export default function Demo() {
  const [open, setOpen] = useState(true)
  const [last, setLast] = useState('')
  useEffect(() => {
    const id = setTimeout(() => setLast(''), 2500)
    return () => clearTimeout(id)
  }, [last])
  return (
    <DemoStage style={{ gap: 44, padding: '14px 24px' }}>
      <HiddenItemHunt
        open={open}
        onOpenChange={setOpen}
        onFound={(_, found, total) => setLast(found === total ? 'That was the last one.' : 'Got one!')}
        style={{ width: 440, maxWidth: '100%' }}
      >
        <div style={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--fg)', padding: '16px 18px' }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Friday dashboard</h3>
          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
            {TILES.map(([label, value]) => (
              <div
                key={label}
                data-hunt=""
                style={{ flex: 1, background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 12px' }}
              >
                <div style={{ color: 'var(--muted)', fontSize: 12 }}>{label}</div>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{value}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 26 }}>
            <DemoButton style={{ padding: '7px 14px' }}>Export report</DemoButton>
            <DemoButton style={{ ...ghost, padding: '7px 14px' }}>Share</DemoButton>
            <DemoButton style={{ ...ghost, padding: '7px 14px' }}>Filter</DemoButton>
          </div>
        </div>
      </HiddenItemHunt>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <DemoButton onClick={() => setOpen((v) => !v)} style={ghost}>
          {open ? 'Put it away' : 'Start the hunt'}
        </DemoButton>
        <span>{(open && last) || 'Five are hiding. Look closely.'}</span>
      </div>
    </DemoStage>
  )
}
