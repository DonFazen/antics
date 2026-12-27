import { DemoCard, DemoStage } from '../../demo-kit'
import { KomaTopSpin } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 44 }}>
      <KomaTopSpin style={{ width: 480, maxWidth: '100%' }}>
        <DemoCard title="New Year games table" style={{ width: '100%' }}>
          Tops, kites and card games in the main hall. Last top standing takes home the rice crackers.
        </DemoCard>
      </KomaTopSpin>
    </DemoStage>
  )
}
