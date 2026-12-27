import { DemoStage } from '../../demo-kit'
import { TapeTrackingMode } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: '14px 20px' }}>
      <TapeTrackingMode style={{ width: 500, maxWidth: '100%' }}>
        <div style={{ height: 208, boxSizing: 'border-box', padding: '46px 26px 0', background: 'linear-gradient(#2b3f96,#e0648c 62%,#ffb36b)', color: '#fff', overflow: 'hidden', position: 'relative' }}>
          <div style={{ position: 'absolute', right: 46, bottom: 34, width: 92, height: 92, borderRadius: '50%', background: '#ffe39a' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 44, background: '#17456b' }} />
          <h2 style={{ position: 'relative', margin: 0, fontSize: 32, fontWeight: 900, lineHeight: 1.1 }}>
            Palm Point
            <br />
            Surf School
          </h2>
          <p style={{ position: 'relative', margin: '8px 0 0', fontSize: 15 }}>Lessons from sunrise, all summer</p>
        </div>
      </TapeTrackingMode>
    </DemoStage>
  )
}
