import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { LotusBreathBloom } from './index'

export default function Demo() {
  const [breaths, setBreaths] = useState(0)
  return (
    <DemoStage>
      <LotusBreathBloom onBreath={setBreaths} style={{ width: 440, maxWidth: '100%' }}>
        <textarea
          aria-label="Demo note"
          placeholder="Write a note. Stuck? Hold the lotus and breathe."
          rows={5}
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            resize: 'none',
            font: 'inherit',
            fontSize: 15,
            lineHeight: 1.5,
            padding: '14px 16px 40px',
            color: 'var(--fg)',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            outline: 'none',
          }}
        />
      </LotusBreathBloom>
      <div style={{ color: 'var(--muted)', fontSize: 14 }}>
        {breaths ? `${breaths} slow breath${breaths === 1 ? '' : 's'}` : 'Press and hold the lotus'}
      </div>
    </DemoStage>
  )
}
