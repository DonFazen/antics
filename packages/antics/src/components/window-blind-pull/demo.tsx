import { DemoStage } from '../../demo-kit'
import { WindowBlindPull } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ height: 380, padding: '24px 64px 24px 24px' }}>
      <WindowBlindPull hour={9} style={{ width: 440, maxWidth: '100%' }}>
        <div
          style={{
            position: 'relative',
            height: 270,
            overflow: 'hidden',
            borderRadius: '0 0 12px 12px',
            background: 'radial-gradient(circle at 72% 34%, #fff3c4 0 24px, transparent 25px), linear-gradient(#5aa9d6, #bfe3ea 58%, #f5e3c0 72%)',
          }}
        >
          <div style={{ position: 'absolute', left: '-12%', bottom: -70, width: '80%', height: 160, borderRadius: '50%', background: '#5f9a72' }} />
          <div style={{ position: 'absolute', right: '-14%', bottom: -84, width: '86%', height: 170, borderRadius: '50%', background: '#3f7d63' }} />
          <div style={{ position: 'absolute', left: 20, bottom: 18, color: '#fff' }}>
            <div style={{ fontSize: 26, fontWeight: 700 }}>Good morning</div>
            <div style={{ fontSize: 14, opacity: 0.9 }}>18 °C, light wind from the west</div>
          </div>
        </div>
      </WindowBlindPull>
    </DemoStage>
  )
}
