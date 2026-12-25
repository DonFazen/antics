import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ReadOnlyGlassCase } from './index'

const field: CSSProperties = {
  font: 'inherit',
  fontSize: 14,
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 10px',
  color: 'var(--fg)',
  background: 'var(--bg)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  outlineOffset: 1,
  resize: 'none',
}

export default function Demo() {
  const [locked, setLocked] = useState(true)
  return (
    <DemoStage>
      <ReadOnlyGlassCase
        locked={locked}
        label="Read-only while we upgrade the database. Editing returns at 14:30."
        style={{ width: 420, maxWidth: '100%', color: 'var(--muted)', textAlign: 'center' }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            padding: 18,
            textAlign: 'left',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            color: 'var(--fg)',
          }}
        >
          <div style={{ fontWeight: 600 }}>Release notes</div>
          <input aria-label="Title" defaultValue="Version 2.4 is out" readOnly={locked} style={field} />
          <textarea
            aria-label="Body"
            rows={3}
            defaultValue="Faster search, a calmer sidebar and export to CSV. Thank you for the bug reports."
            readOnly={locked}
            style={field}
          />
        </div>
      </ReadOnlyGlassCase>
      <DemoButton
        onClick={() => setLocked((v) => !v)}
        style={{ background: 'transparent', color: 'var(--fg)', borderColor: 'var(--border)' }}
      >
        {locked ? 'Simulate write access back' : 'Simulate read-only mode'}
      </DemoButton>
    </DemoStage>
  )
}
