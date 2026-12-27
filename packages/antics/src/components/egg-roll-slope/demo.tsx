import { EggRollSlope } from './index'

const shelf = { position: 'absolute', boxSizing: 'border-box', padding: '13px 16px', background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 10 } as const

export default function Demo() {
  return (
    <EggRollSlope style={{ width: '100%', height: 380 }}>
      {[
        ['Sunday', 'Garden opens at ten', { left: '6%', top: 92, width: '46%' }],
        ['Bring', 'A basket and boots', { right: '7%', top: 176, width: '42%' }],
        ['After', 'Lunch under the pear tree', { left: '12%', top: 262, width: '44%' }],
      ].map(([a, b, at]) => (
        <div key={a as string} data-ledge="" style={{ ...shelf, ...(at as object) }}>
          <b style={{ color: 'var(--fg)' }}>{a as string}</b>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b as string}</div>
        </div>
      ))}
    </EggRollSlope>
  )
}
