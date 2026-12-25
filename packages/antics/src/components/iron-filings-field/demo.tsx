import { DemoButton, DemoStage } from '../../demo-kit'
import { IronFilingsField } from './index'

export default function Demo() {
  return (
    <IronFilingsField style={{ width: '100%' }}>
      <DemoStage style={{ flexDirection: 'row', gap: 150, flexWrap: 'wrap' }}>
        <DemoButton style={{ fontSize: 16, padding: '12px 22px' }}>North</DemoButton>
        <DemoButton
          style={{ fontSize: 16, padding: '12px 22px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          South
        </DemoButton>
      </DemoStage>
    </IronFilingsField>
  )
}
