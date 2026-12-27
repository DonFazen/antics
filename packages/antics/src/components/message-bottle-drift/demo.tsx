import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { MessageBottleDrift } from './index'

const NOTES = [
  'Hello from the bottom of the page. Hardly anyone gets this far. What brought you here?',
  'Found your bottle! The gulls say hi. Send another when the wind turns.',
  'It is raining on this side of the site. Tell me something nice.',
]

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, padding: 0 }}>
      <MessageBottleDrift note={NOTES[n % NOTES.length]} onCast={() => setTimeout(() => setN(n + 1), 600)} style={{ width: '100%' }}>
        <footer
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            padding: '20px 26px',
            background: 'var(--panel-2)',
            color: 'var(--muted)',
            fontSize: 14,
          }}
        >
          <span style={{ color: 'var(--fg)', fontWeight: 600 }}>Harbour Notes</span>
          <span>About</span>
          <span>Archive</span>
          <span>Contact</span>
        </footer>
      </MessageBottleDrift>
    </DemoStage>
  )
}
