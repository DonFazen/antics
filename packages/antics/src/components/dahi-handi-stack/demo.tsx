import { DemoStage } from '../../demo-kit'
import { DahiHandiStack } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', minHeight: 370, padding: '0 24px 24px' }}>
      <DahiHandiStack style={{ width: 420, maxWidth: '100%' }}>
        <div style={{ padding: '22px 24px', borderRadius: 16, background: 'var(--panel)', border: '1px solid var(--border)', minHeight: 124, boxSizing: 'border-box' }}>
          <div style={{ fontSize: 19, fontWeight: 700 }}>Street finals at six</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>Twelve teams, one pot, a lot of curd.</div>
        </div>
      </DahiHandiStack>
    </DemoStage>
  )
}
