import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { ElasticTailCursor } from './index'

export default function Demo() {
  return (
    <ElasticTailCursor style={{ width: '100%' }}>
      <DemoStage style={{ minHeight: 380, flexDirection: 'row', flexWrap: 'wrap', gap: 'clamp(24px, 9vw, 90px)', alignContent: 'center' }}>
        <div data-solid="" style={{ borderRadius: 12 }}>
          <DemoCard title="Studio hours" style={{ width: 220 }}>
            Tuesday to Friday, ten until late.
          </DemoCard>
        </div>
        <DemoButton>Book a table</DemoButton>
      </DemoStage>
    </ElasticTailCursor>
  )
}
