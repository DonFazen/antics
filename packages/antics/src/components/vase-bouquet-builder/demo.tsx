import { DemoStage } from '../../demo-kit'
import { VaseBouquetBuilder } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: '12px 16px' }}>
      <VaseBouquetBuilder style={{ width: 480, maxWidth: '100%' }} />
    </DemoStage>
  )
}
