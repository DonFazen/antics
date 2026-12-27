import { DemoButton, DemoStage } from '../../demo-kit'
import { ChakriSpinBorder } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ gap: 26, minHeight: 360, paddingTop: 60 }}>
      <ChakriSpinBorder>
        <DemoButton style={{ fontSize: 18, padding: '18px 44px', borderRadius: 14 }}>Shop the festive sale</DemoButton>
      </ChakriSpinBorder>
      <div style={{ color: 'var(--muted)', fontSize: 14 }}>Ends Sunday at midnight</div>
    </DemoStage>
  )
}
