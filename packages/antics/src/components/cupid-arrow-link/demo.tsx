import { CupidArrowLink } from './index'

const people = [
  ['Priya', 'Plays the cello', '#b45309'],
  ['Marlow', 'Bakes at midnight', '#0f766e'],
  ['Ines', 'Knows every star', '#6d28d9'],
]

export default function Demo() {
  return (
    <CupidArrowLink style={{ width: '100%', height: 380 }}>
      <div style={{ height: '100%', boxSizing: 'border-box', display: 'grid', alignContent: 'center', justifyItems: 'end', gap: 16, padding: '0 5%' }}>
        {people.map(([name, line, color], i) => (
          <div
            key={name}
            data-heart=""
            style={{ width: '47%', maxWidth: 230, marginRight: i === 1 ? '9%' : 0, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 12px', background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 14 }}
          >
            <span style={{ flex: 'none', display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 20, background: color, color: '#fff', fontWeight: 700 }}>{name[0]}</span>
            <span style={{ minWidth: 0 }}>
              <b style={{ color: 'var(--fg)' }}>{name}</b>
              <span style={{ display: 'block', fontSize: 12.5, lineHeight: 1.3, color: 'var(--muted)' }}>{line}</span>
            </span>
          </div>
        ))}
      </div>
    </CupidArrowLink>
  )
}
