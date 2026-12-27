import { DemoStage } from '../../demo-kit'
import { HandiRopeTease } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 370, padding: '0 34px 22px' }}>
      <HandiRopeTease style={{ width: 400, maxWidth: '100%' }}>
        <div style={{ padding: '20px 24px', borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--border)', minHeight: 112, boxSizing: 'border-box' }}>
          <div style={{ fontSize: 19, fontWeight: 700 }}>Almost there</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>Your seats are held for ten minutes.</div>
        </div>
      </HandiRopeTease>
    </DemoStage>
  )
}
