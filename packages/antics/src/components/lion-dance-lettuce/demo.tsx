import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { LionDanceLettuce } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 26 }}>
      <LionDanceLettuce style={{ width: 400, maxWidth: '100%' }}>
        <DemoCard title="Lunar New Year opening hours" style={{ width: '100%' }}>
          <div style={{ marginBottom: 12 }}>We reopen on the fourth day. Orders placed before then ship first.</div>
          <DemoButton>See the calendar</DemoButton>
        </DemoCard>
      </LionDanceLettuce>
    </DemoStage>
  )
}
