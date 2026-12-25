import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { DungeonMapSitemap } from './index'

const PAGES = ['Home', 'Docs', 'Pricing', 'Blog', 'Team', 'Status'].map((label) => ({ id: label.toLowerCase(), label }))

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState('home')
  const title = PAGES.find((p) => p.id === page)?.label
  return (
    <DemoStage>
      <DungeonMapSitemap rooms={PAGES} open={open} onOpenChange={setOpen} onEnter={setPage} style={{ width: 460, maxWidth: '100%' }}>
        <div
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            color: 'var(--fg)',
            padding: 18,
            minHeight: 226,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 14, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700 }}>acme</span>
            <span style={{ flex: 1 }} />
            {PAGES.map((p) => (
              <span key={p.id} style={{ color: p.id === page ? 'var(--accent)' : 'var(--muted)', fontWeight: p.id === page ? 700 : 400 }}>
                {p.label}
              </span>
            ))}
          </div>
          <div style={{ fontWeight: 700, fontSize: 22, marginTop: 34 }}>{title}</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.5, marginTop: 6 }}>
            You are on the {title} page. Six pages, six rooms: walk into one on the map and this page follows you there.
          </div>
        </div>
      </DungeonMapSitemap>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>
          Type <b style={{ color: 'var(--fg)', letterSpacing: 2 }}>map</b> or
        </span>
        <DemoButton
          onClick={() => setOpen((v) => !v)}
          style={{ padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          {open ? 'Fold it away' : 'Unfold the map'}
        </DemoButton>
        <span>then walk with the arrow keys</span>
      </div>
    </DemoStage>
  )
}
