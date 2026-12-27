import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SongkranBucketDouse } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 30 }}>
      <SongkranBucketDouse style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Songkran street party" style={{ width: '100%' }}>
          <div style={{ marginBottom: 12 }}>Water fights from ten till sunset. Leave your phone in the dry box by the gate.</div>
          <DemoButton>Count me in</DemoButton>
        </DemoCard>
      </SongkranBucketDouse>
    </DemoStage>
  )
}
