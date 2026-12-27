import { DemoStage } from '../../demo-kit'
import { HongbaoCornerPull } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 372, paddingBottom: 34 }}>
      <HongbaoCornerPull message="Free delivery: LUCKY8" style={{ width: 440, maxWidth: '100%' }}>
        <div style={{ padding: '20px 24px', borderRadius: 16, background: 'var(--panel-2)', border: '1px solid var(--border)', minHeight: 100, boxSizing: 'border-box' }}>
          <div style={{ fontSize: 19, fontWeight: 700 }}>Happy New Year</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>A little something is waiting for you.</div>
        </div>
      </HongbaoCornerPull>
    </DemoStage>
  )
}
