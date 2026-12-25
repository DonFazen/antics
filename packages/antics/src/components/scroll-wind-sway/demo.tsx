import { DemoStage } from '../../demo-kit'
import { ScrollWindSway } from './index'

const NOTES: [string, string, string][] = [
  ['#ff8a5b', 'Harbour ferry', 'Leaves every 20 minutes from pier 4'],
  ['#7cc6fe', 'Night market', 'Stalls open at dusk along Canal Street'],
  ['#b79cff', 'Rooftop cinema', 'Blankets provided, bring your own snacks'],
  ['#7fd08a', 'Botanic walk', 'Guided tour of the fern house at 10'],
  ['#ffc857', 'Record fair', 'Crates of vinyl in the old tram depot'],
  ['#ff7eb6', 'Kite meetup', 'South beach, whenever the wind is up'],
  ['#5fd3c4', 'Bookbinding class', 'Stitch a notebook in an afternoon'],
  ['#f2a65a', 'Bread swap', 'Trade a loaf with your neighbours'],
  ['#9fb4ff', 'Tide pools', 'Low tide at 4:12, wear old shoes'],
]

export default function Demo() {
  return (
    <DemoStage style={{ gap: 12 }}>
      <ScrollWindSway
        style={{
          height: 270,
          width: 360,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          background: 'var(--bg)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
        }}
      >
        {NOTES.map(([color, title, text]) => (
          <div
            key={title}
            style={{
              flex: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 14px',
              background: 'var(--panel)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: '0 6px 14px rgba(0,0,0,.25)',
            }}
          >
            <span style={{ flex: 'none', width: 34, height: 34, borderRadius: 10, background: color }} />
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', color: 'var(--fg)', fontWeight: 600, fontSize: 14 }}>{title}</span>
              <span style={{ display: 'block', color: 'var(--muted)', fontSize: 13 }}>{text}</span>
            </span>
          </div>
        ))}
      </ScrollWindSway>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Scroll the list and the cards swing like hanging signs.</div>
    </DemoStage>
  )
}
