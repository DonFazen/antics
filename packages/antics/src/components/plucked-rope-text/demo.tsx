import { DemoStage } from '../../demo-kit'
import { PluckedRopeText } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ gap: 14, containerType: 'inline-size' }}>
      <div
        style={{
          margin: 0,
          color: 'var(--fg)',
          fontWeight: 800,
          fontSize: 'clamp(24px, 12cqw, 50px)',
          letterSpacing: '-0.01em',
          lineHeight: 1.3,
        }}
        role="heading"
        aria-level={2}
      >
        <PluckedRopeText>Go on, pluck me</PluckedRopeText>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 'clamp(12px, 4.6cqw, 15px)' }}>
        <PluckedRopeText accent="#7cc6fe" tension={0.5} damping={0.8}>
          a slacker rope makes slower, lazier waves
        </PluckedRopeText>
      </div>
    </DemoStage>
  )
}
