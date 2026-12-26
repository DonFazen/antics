import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CoinDropIntoTotal } from './index'

const NEXT = [
  ['Walnut tray', 84],
  ['Clay mug', 26],
  ['Oak stool', 139],
  ['Linen apron', 47],
] as const

export default function Demo() {
  const [orders, setOrders] = useState([1, 0])
  const total = orders.reduce((sum, i) => sum + NEXT[i % 4][1], 0) + 1200
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 26, gap: 0 }}>
      <div style={{ width: 340, maxWidth: '100%', display: 'grid', gap: 8, marginBottom: 96 }}>
        {orders.slice(0, 2).map((i, k) => (
          <div key={orders.length - k} className={k ? undefined : 'coin-demo-newest'} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 14px', borderRadius: 10, background: 'var(--panel-2)', border: '1px solid var(--border)', color: k ? 'var(--muted)' : 'var(--fg)', fontSize: 14 }}>
            <span>{NEXT[i % 4][0]}</span>
            <b>${NEXT[i % 4][1]}</b>
          </div>
        ))}
      </div>
      <CoinDropIntoTotal total={total} source=".coin-demo-newest" style={{ width: 340, maxWidth: '100%' }}>
        {(shown) => (
          <div style={{ padding: '20px 18px 16px', borderRadius: 16, background: 'linear-gradient(180deg,#2a3350,#1b2236)', border: '1px solid #3a4568', textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: '#aab5d0' }}>Revenue today</div>
            <div style={{ fontSize: 38, fontWeight: 780, lineHeight: 1.2, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>${shown.toLocaleString('en-US')}</div>
          </div>
        )}
      </CoinDropIntoTotal>
      <DemoButton onClick={() => setOrders((o) => [o.length, ...o])} style={{ marginTop: 18 }}>
        New order
      </DemoButton>
    </DemoStage>
  )
}
