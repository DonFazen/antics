import { useRef, useState } from 'react'
import { DemoButton } from '../../demo-kit'
import { ToastTossDismiss } from './index'

const ALL = [
  { title: 'Order packed', body: 'Two mugs, one very large plate', color: '#2fb47c', icon: '✓' },
  { title: 'New message from Mei', body: 'Are you bringing the ladder?', color: '#4d8dff', icon: '✉' },
  { title: 'Kiln is at 1,220°', body: 'Safe to open around nine', color: '#ff7a45', icon: '♨' },
]

export default function Demo() {
  const next = useRef(3)
  const [toasts, setToasts] = useState(() => ALL.map((t, id) => ({ ...t, id })))
  const add = () => setToasts((all) => [...all.slice(-3), { ...ALL[next.current % 3], id: next.current++ }])
  return (
    <ToastTossDismiss toasts={toasts} onDismiss={(id) => setToasts((all) => all.filter((t) => t.id !== id))} style={{ width: '100%' }}>
      <div style={{ height: 380, boxSizing: 'border-box', padding: 28 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--fg)' }}>Clayworks</div>
        <div style={{ margin: '6px 0 16px', fontSize: 14, color: 'var(--muted)' }}>Studio dashboard</div>
        <DemoButton onClick={add}>Send a toast</DemoButton>
      </div>
    </ToastTossDismiss>
  )
}
