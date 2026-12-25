import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PinItemThumbtack } from './index'

const NOTES = [
  { title: 'Standup, 9:30', text: 'Demo the new export flow. Ask about the staging outage.', color: '#e5484d' },
  { title: 'Release checklist', text: 'Changelog, screenshots, and a rollback plan before Friday.', color: '#3e9bff' },
]

export default function Demo() {
  const [pinned, setPinned] = useState([true, false])
  const quiet = { background: 'var(--panel-2)', color: 'var(--fg)', border: '1px solid var(--border)' }

  return (
    <DemoStage style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 28 }}>
      {NOTES.map((note, i) => (
        <PinItemThumbtack key={note.title} pinned={pinned[i]} color={note.color} intensity={i ? 'high' : 'medium'} style={{ width: 220, maxWidth: '100%' }}>
          <div
            style={{
              background: 'var(--panel)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--fg)',
              padding: '28px 16px 16px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontWeight: 600 }}>{note.title}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.5, margin: '6px 0 14px' }}>{note.text}</div>
            <DemoButton
              style={{ padding: '6px 12px', fontSize: 13, ...(pinned[i] ? quiet : null) }}
              onClick={() => setPinned(pinned.map((p, j) => (j === i ? !p : p)))}
            >
              {pinned[i] ? 'Unpin' : 'Pin'}
            </DemoButton>
          </div>
        </PinItemThumbtack>
      ))}
    </DemoStage>
  )
}
