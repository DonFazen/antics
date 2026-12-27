import { TapeMeasureSnapback } from './index'

const box = { background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 12, boxSizing: 'border-box' } as const

export default function Demo() {
  return (
    <TapeMeasureSnapback style={{ width: '100%', height: 380 }}>
      <div style={{ height: '100%', boxSizing: 'border-box', padding: '28px 8% 0', display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 18, alignContent: 'start' }}>
        <div data-measure="" style={{ ...box, height: 150, padding: 16 }}>
          <b style={{ color: 'var(--fg)' }}>Oak shelf, long</b>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Will it fit above the desk?</div>
          <div style={{ marginTop: 26, height: 12, borderRadius: 3, background: '#a8703c', boxShadow: '0 4px 0 #6d4420' }} />
        </div>
        <div style={{ display: 'grid', gap: 18 }}>
          <div data-measure="" style={{ ...box, padding: '14px 16px', color: 'var(--muted)', fontSize: 13 }}>
            Desk
          </div>
          <div data-measure="" style={{ ...box, padding: '14px 16px', color: 'var(--muted)', fontSize: 13 }}>
            Window
          </div>
        </div>
      </div>
    </TapeMeasureSnapback>
  )
}
