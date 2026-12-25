import { DemoCard, DemoStage } from '../../demo-kit'
import { LeafPileDive } from './index'

const items = ['Inbox', 'Projects', 'Garden notes', 'Archive']

export default function Demo() {
  return (
    <DemoStage style={{ flexDirection: 'row', alignItems: 'flex-end', paddingTop: 72 }}>
      <LeafPileDive style={{ width: 250, maxWidth: '55%' }}>
        <aside
          style={{
            height: 236,
            boxSizing: 'border-box',
            padding: 16,
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--fg)',
            fontSize: 14,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 10 }}>Workspace</div>
          {items.map((item, i) => (
            <div
              key={item}
              style={{
                padding: '6px 8px',
                borderRadius: 8,
                color: i ? 'var(--muted)' : 'var(--fg)',
                background: i ? 'transparent' : 'var(--panel-2)',
              }}
            >
              {item}
            </div>
          ))}
        </aside>
      </LeafPileDive>
      <DemoCard title="October" style={{ width: 230 }}>
        The sidebar has not been raked in a while. Dive in.
      </DemoCard>
    </DemoStage>
  )
}
