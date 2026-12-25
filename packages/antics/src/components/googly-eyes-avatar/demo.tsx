import { DemoStage } from '../../demo-kit'
import { GooglyEyesAvatar } from './index'

/** A plain round avatar drawn with CSS: a blob of colour and a small smile. */
function Face({ size, color }: { size: number; color: string }) {
  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        boxShadow: 'inset 0 -10px 18px rgba(0,0,0,.2), inset 0 6px 10px rgba(255,255,255,.18)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '37%',
          top: '62%',
          width: '26%',
          height: '13%',
          borderBottom: `${Math.max(2, size / 34)}px solid rgba(20,22,28,.7)`,
          borderRadius: '0 0 50% 50%',
        }}
      />
    </div>
  )
}

const TEAM = ['#ff8a5b', '#7cc6fe', '#b79cff']

export default function Demo() {
  return (
    <DemoStage style={{ flexDirection: 'row', flexWrap: 'wrap', gap: '18px 32px' }}>
      <GooglyEyesAvatar style={{ width: 148, height: 148 }}>
        <Face size={148} color="#ffc857" />
      </GooglyEyesAvatar>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 20 }}>Riley Park</div>
        <div style={{ color: 'var(--muted)', fontSize: 14 }}>is keeping an eye on your cursor</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          {TEAM.map((color) => (
            <GooglyEyesAvatar key={color} size={0.17} style={{ width: 56, height: 56 }}>
              <Face size={56} color={color} />
            </GooglyEyesAvatar>
          ))}
        </div>
      </div>
    </DemoStage>
  )
}
