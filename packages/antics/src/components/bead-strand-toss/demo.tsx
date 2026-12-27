import { BeadStrandToss } from './index'

const people = [
  ['Mika', '#7c3aed', 'Trumpet'],
  ['Joss', '#0f766e', 'Float driver'],
  ['Remy', '#b45309', 'Costumes'],
]

export default function Demo() {
  return (
    <BeadStrandToss style={{ width: '100%', height: 380 }}>
      <div style={{ height: '100%', boxSizing: 'border-box', padding: '0 4% 56px', display: 'flex', gap: '7%', alignItems: 'flex-end', justifyContent: 'center' }}>
        {people.map(([name, color, role], i) => (
          <div
            key={name}
            data-hang=""
            style={{ flex: '0 1 180px', minWidth: 0, marginBottom: i === 1 ? 0 : 50, padding: '18px 8px 16px', textAlign: 'center', background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 14 }}
          >
            <span style={{ display: 'grid', placeItems: 'center', width: 46, height: 46, margin: '0 auto 8px', borderRadius: 23, background: color, color: '#fff', fontWeight: 700 }}>{name[0]}</span>
            <b style={{ color: 'var(--fg)' }}>{name}</b>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>{role}</div>
          </div>
        ))}
      </div>
    </BeadStrandToss>
  )
}
