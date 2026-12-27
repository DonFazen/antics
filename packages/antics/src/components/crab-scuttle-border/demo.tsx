import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { CrabScuttleBorder } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 48 }}>
      <CrabScuttleBorder style={{ width: 460, maxWidth: '100%' }}>
        <DemoCard title="Low tide at 16:20" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <span>The sandbar walk is open for two hours.</span>
            <DemoButton>Book</DemoButton>
          </div>
        </DemoCard>
      </CrabScuttleBorder>
    </DemoStage>
  )
}
