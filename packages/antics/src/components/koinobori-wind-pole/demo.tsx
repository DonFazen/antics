import { DemoCard, DemoStage } from '../../demo-kit'
import { KoinoboriWindPole } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 34 }}>
      <KoinoboriWindPole style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Children's Day picnic" style={{ width: '100%' }}>
          Kites, rice balls and three-legged races on the riverbank. Fifth of May, whatever the weather.
        </DemoCard>
      </KoinoboriWindPole>
    </DemoStage>
  )
}
