import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ReceiptPrinterRoll } from './index'

const ITEMS: [string, string][] = [
  ['Dot notebook', '$18.00'],
  ['Shipping', '$6.00'],
]

export default function Demo() {
  const [orders, setOrders] = useState(0)

  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingBottom: 150 }}>
      <DemoCard title="Your order" style={{ width: 300 }}>
        {ITEMS.map(([label, amount]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{label}</span>
            <span>{amount}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}>
          <ReceiptPrinterRoll trigger={orders} lines={ITEMS} total="$24.00">
            <DemoButton style={{ minWidth: 180 }} onClick={() => setOrders(orders + 1)}>
              Pay $24.00
            </DemoButton>
          </ReceiptPrinterRoll>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
