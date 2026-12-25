import { DemoStage } from '../../demo-kit'
import { FallingDeletedLetters } from './index'

export default function Demo() {
  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: '16px 18px 8px',
          width: 400,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <label htmlFor="fdl-bio" style={{ display: 'block', color: 'var(--muted)', fontSize: 13, marginBottom: 8 }}>
          Your bio
        </label>
        <FallingDeletedLetters seed="tpyo?!" drop={48}>
          <input
            id="fdl-bio"
            defaultValue="I definately never make typos"
            spellCheck={false}
            style={{
              display: 'block',
              width: '100%',
              boxSizing: 'border-box',
              font: 'inherit',
              fontSize: 17,
              color: 'var(--fg)',
              background: 'var(--panel-2)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '10px 12px',
            }}
          />
        </FallingDeletedLetters>
        {/* room for the pile */}
        <div style={{ height: 48 }} />
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Backspace a few letters, then sweep the pile away.</div>
    </DemoStage>
  )
}
