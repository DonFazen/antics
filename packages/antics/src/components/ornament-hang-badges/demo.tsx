import { DemoStage } from '../../demo-kit'
import { OrnamentHangBadges } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', paddingTop: 44 }}>
      <OrnamentHangBadges style={{ width: 400, maxWidth: '100%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '16px 18px',
            borderRadius: 14,
            background: 'var(--panel)',
            border: '1px solid var(--border)',
          }}
        >
          <span style={{ display: 'grid', placeItems: 'center', width: 42, height: 42, borderRadius: 21, background: '#0f766e', color: '#fff', fontWeight: 700 }}>NO</span>
          <span style={{ flex: 1 }}>
            <b style={{ display: 'block', color: 'var(--fg)' }}>Nora Oduya</b>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>Out until 6 January</span>
          </span>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>Design</span>
        </div>
      </OrnamentHangBadges>
    </DemoStage>
  )
}
