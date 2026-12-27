import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { AnarFountainSubmit } from './index'

export default function Demo() {
  const [orders, setOrders] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 370, gap: 14, paddingBottom: 34 }}>
      <AnarFountainSubmit fire={orders} height={165}>
        <DemoButton onClick={() => setOrders((n) => n + 1)} style={{ fontSize: 16, padding: '14px 56px' }}>
          Place order
        </DemoButton>
      </AnarFountainSubmit>
      <div data-bounce="" style={{ width: 320, maxWidth: '100%', padding: '12px 16px', boxSizing: 'border-box', borderRadius: 12, background: 'var(--panel)', border: '1px solid var(--border)', color: 'var(--muted)', fontSize: 14, textAlign: 'center' }}>
        {orders ? 'Order placed. Thank you!' : '1 gift box of sweets, 480 g'}
      </div>
    </DemoStage>
  )
}
