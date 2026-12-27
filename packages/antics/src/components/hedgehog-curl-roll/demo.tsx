import { DemoStage } from '../../demo-kit'
import { HedgehogCurlRoll } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 56 }}>
      <HedgehogCurlRoll style={{ width: 600, maxWidth: '100%' }}>
        <footer
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 14,
            padding: '20px 24px',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
            background: 'var(--panel)',
            color: 'var(--muted)',
            fontSize: 14,
          }}
        >
          <span style={{ color: 'var(--fg)', fontWeight: 600 }}>Bramble &amp; Co</span>
          <span>Shop</span>
          <span>Garden</span>
          <span>Help</span>
        </footer>
      </HedgehogCurlRoll>
    </DemoStage>
  )
}
