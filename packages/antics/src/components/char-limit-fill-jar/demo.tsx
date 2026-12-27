import { DemoStage } from '../../demo-kit'
import { CharLimitFillJar } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, paddingTop: 100 }}>
      <CharLimitFillJar style={{ width: 480, maxWidth: '100%' }}>
        <label style={{ display: 'grid', gap: 8, fontSize: 14, color: 'var(--muted)' }}>
          Gift message
          <textarea
            rows={4}
            defaultValue="Happy birthday, you old legend! See you"
            style={{
              font: '500 16px/1.45 inherit',
              fontFamily: 'inherit',
              width: '100%',
              boxSizing: 'border-box',
              padding: 12,
              resize: 'none',
              color: 'var(--fg)',
              background: 'var(--panel)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
            }}
          />
        </label>
      </CharLimitFillJar>
    </DemoStage>
  )
}
