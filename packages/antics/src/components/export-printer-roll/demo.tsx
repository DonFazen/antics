import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ExportPrinterRoll } from './index'

export default function Demo() {
  const [value, setValue] = useState<number | undefined>(0.3)
  const going = value !== undefined && value < 1

  // A fake export: about 20 s, uneven. It waits for you to press Export again.
  useEffect(() => {
    if (!going) return
    const id = setInterval(() => setValue((v = 0) => Math.min(1, v + Math.random() * 0.045)), 400)
    return () => clearInterval(id)
  }, [going])

  return (
    <DemoStage style={{ padding: 14, justifyContent: 'flex-start' }}>
      <DemoCard style={{ width: 380, height: 352 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
          <b style={{ color: 'var(--fg)' }}>March orders</b>
          <span>{going ? `Exporting, ${Math.round(value * 100)}%` : value ? 'Ready' : '2,418 rows'}</span>
        </div>
        <ExportPrinterRoll
          value={value}
          label="Exporting march-orders.csv"
          result={
            <div style={{ marginTop: 16, padding: '14px 18px', borderRadius: 10, background: 'var(--panel-2)', border: '1px solid var(--border)' }}>
              <a href="#march-orders" onClick={(e) => e.preventDefault()} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                Download march-orders.csv
              </a>
              <div style={{ marginTop: 4 }}>2,418 rows, 640 kB</div>
            </div>
          }
        >
          <DemoButton onClick={() => setValue(0)} style={{ width: 214 }}>
            {going ? 'Start over' : 'Export'}
          </DemoButton>
        </ExportPrinterRoll>
      </DemoCard>
    </DemoStage>
  )
}
