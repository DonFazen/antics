import { DemoStage } from '../../demo-kit'
import { RainStreakPane } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 16 }}>
      <RainStreakPane style={{ width: 480, maxWidth: '100%' }}>
        <div
          style={{
            height: 270,
            boxSizing: 'border-box',
            padding: 24,
            borderRadius: 14,
            color: '#fff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'radial-gradient(circle at 78% 30%,#ffb36b 0 6%,#ffb36b00 26%),radial-gradient(circle at 20% 80%,#5b7cff66,#5b7cff00 45%),linear-gradient(160deg,#2b3a63,#131a33)',
          }}
        >
          <div style={{ fontSize: 14, opacity: 0.85 }}>Harbour Street</div>
          <div>
            <div style={{ fontSize: 52, fontWeight: 700, lineHeight: 1 }}>11°</div>
            <div style={{ marginTop: 8, fontSize: 15 }}>Rain until about six</div>
          </div>
        </div>
      </RainStreakPane>
    </DemoStage>
  )
}
