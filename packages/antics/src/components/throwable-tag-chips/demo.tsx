import { useState } from 'react'
import { ThrowableTagChips } from './index'

export default function Demo() {
  const [tag, setTag] = useState('')
  return (
    <div style={{ position: 'relative', width: '100%', height: 380 }}>
      <div style={{ position: 'absolute', top: 26, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--fg)' }}>Workshops</div>
        <div style={{ marginTop: 4, fontSize: 14, color: 'var(--muted)' }}>{tag ? `Showing ${tag}` : 'Pick a craft'}</div>
      </div>
      <ThrowableTagChips onSelect={setTag} style={{ height: '100%', boxSizing: 'border-box', padding: '40px min(12%, 90px) 0' }} />
    </div>
  )
}
