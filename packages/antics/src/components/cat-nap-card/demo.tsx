import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { CatNapCard } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 40 }}>
      <CatNapCard style={{ width: 460, maxWidth: '100%' }}>
        <DemoCard title="This week" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Your most opened list. Eleven things left.</span>
            <DemoButton>Open</DemoButton>
          </div>
        </DemoCard>
      </CatNapCard>
    </DemoStage>
  )
}
