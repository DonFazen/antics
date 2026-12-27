import type { CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { MonarchFlutterLanding } from './index'

const field: CSSProperties = {
  font: 'inherit',
  fontSize: 15,
  padding: '13px 14px',
  color: 'var(--fg)',
  background: 'var(--panel)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  width: '100%',
  boxSizing: 'border-box',
}

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 376 }}>
      <MonarchFlutterLanding count={9} size={1.35} style={{ width: 380, maxWidth: '100%' }}>
        <div style={{ display: 'grid', gap: 40, paddingTop: 20 }}>
          <input style={field} placeholder="Name" aria-label="Name" />
          <input style={field} placeholder="Garden or balcony?" aria-label="Garden or balcony?" />
          <DemoButton style={{ justifySelf: 'end' }}>Send me seeds</DemoButton>
        </div>
      </MonarchFlutterLanding>
    </DemoStage>
  )
}
