import { DemoButton } from '../../demo-kit'
import { InkSplatClick } from './index'

export default function Demo() {
  return (
    <InkSplatClick style={{ width: '100%', userSelect: 'none' }}>
      <div style={{ minHeight: 380, boxSizing: 'border-box', padding: 28, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ fontSize: 34, lineHeight: 1.1, fontWeight: 800, color: 'var(--fg)' }}>
          Make a<br />
          proper mess
        </div>
        <div style={{ fontSize: 14, color: 'var(--muted)', maxWidth: 240 }}>Screen-printing workshops, Saturdays at the mill.</div>
        <DemoButton>See dates</DemoButton>
      </div>
    </InkSplatClick>
  )
}
