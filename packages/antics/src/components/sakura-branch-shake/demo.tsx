import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SakuraBranchShake } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 40 }}>
      <SakuraBranchShake style={{ width: 400, maxWidth: '100%' }}>
        <DemoCard title="Picnic under the trees" style={{ width: '100%' }}>
          <div style={{ marginBottom: 12 }}>Saturday, 11 am, by the river. Bring a blanket and something to share.</div>
          <DemoButton>I will be there</DemoButton>
        </DemoCard>
      </SakuraBranchShake>
    </DemoStage>
  )
}
