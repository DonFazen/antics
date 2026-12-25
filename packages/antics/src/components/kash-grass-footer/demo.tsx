import { DemoStage } from '../../demo-kit'
import { KashGrassFooter } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 40 }}>
      <KashGrassFooter style={{ width: 520, maxWidth: '100%' }}>
        <footer
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px 18px',
            padding: '16px 18px',
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--muted)',
            fontSize: 14,
          }}
        >
          <span style={{ fontWeight: 700, color: 'var(--fg)' }}>acme</span>
          <span style={{ flex: '1 0 auto' }}>© 2026 · Made by the river</span>
          <span>About</span>
          <span>Careers</span>
          <span>Contact</span>
        </footer>
      </KashGrassFooter>
    </DemoStage>
  )
}
