import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { SkippingStoneFlick } from './index'

export default function Demo() {
  const [last, setLast] = useState(0)
  return (
    <DemoStage>
      <div style={{ color: 'var(--muted)', fontSize: 14, minHeight: 20 }}>
        {last ? `That one skipped ${last} time${last === 1 ? '' : 's'}.` : 'Flick the cursor across the water.'}
      </div>
      <SkippingStoneFlick radius={14} height={60} onSkip={setLast} style={{ width: 520, maxWidth: '100%' }}>
        <footer
          style={{
            display: 'flex',
            gap: 18,
            padding: '14px 18px',
            fontSize: 14,
            color: 'var(--muted)',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderTop: 0,
            borderRadius: '0 0 14px 14px',
          }}
        >
          <span style={{ fontWeight: 700, color: 'var(--fg)' }}>acme</span>
          <span style={{ flex: 1 }} />
          <span>Docs</span>
          <span>Status</span>
          <span>Privacy</span>
        </footer>
      </SkippingStoneFlick>
    </DemoStage>
  )
}
