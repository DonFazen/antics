import { DemoButton, DemoStage } from '../../demo-kit'
import { FlashlightRevealPanel } from './index'

const FINDS: [string, string, string][] = [
  ['#ffc857', 'Brass compass', 'points north-ish'],
  ['#7cc6fe', 'Sea glass', 'mostly blue'],
  ['#ff8a5b', 'Ticket stub', 'row G, 1987'],
  ['#b79cff', 'Tin robot', 'key missing'],
]

export default function Demo() {
  return (
    <DemoStage style={{ gap: 10, padding: 11, containerType: 'inline-size' }}>
      <FlashlightRevealPanel
        style={{
          width: 440,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 16,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
        }}
      >
        <div style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 19, marginBottom: 8 }}>Found in the attic</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
          {FINDS.map(([color, name, note]) => (
            <div
              key={name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '5px 10px',
                background: 'var(--panel-2)',
                border: '1px solid var(--border)',
                borderRadius: 10,
              }}
            >
              <span style={{ flex: 'none', width: 24, height: 24, borderRadius: '50%', background: color }} />
              <span style={{ minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}>
                <span style={{ flexBasis: 'clamp(0px, (100cqw - 420px) * 999, 100%)', color: 'var(--fg)', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap' }}>{name}</span>
                <span style={{ display: 'block', color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap' }}>{note}</span>
              </span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
          <DemoButton>Keep them all</DemoButton>
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>4 things in the box</span>
        </div>
      </FlashlightRevealPanel>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Look around. Click for a wider beam.</div>
    </DemoStage>
  )
}
