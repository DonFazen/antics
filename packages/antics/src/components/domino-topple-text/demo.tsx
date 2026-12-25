import { DemoStage } from '../../demo-kit'
import { DominoToppleText } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ gap: 18, containerType: 'inline-size' }}>
      <div
        style={{
          margin: 0,
          color: 'var(--fg)',
          fontWeight: 800,
          fontSize: 'clamp(24px, 11cqw, 48px)',
          letterSpacing: '0.04em',
          lineHeight: 1.3,
        }}
        role="heading"
        aria-level={2}
      >
        <DominoToppleText intro>Knock me over</DominoToppleText>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 'clamp(11px, 4cqw, 15px)', letterSpacing: '0.03em' }}>
        <DominoToppleText lean={50} hold={2200}>
          push from either end, they fall the way you push
        </DominoToppleText>
      </div>
    </DemoStage>
  )
}
