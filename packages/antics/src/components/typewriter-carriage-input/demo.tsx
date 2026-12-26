import { DemoStage } from '../../demo-kit'
import { TypewriterCarriageInput } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: '10px 24px 22px', overflow: 'hidden' }}>
      <TypewriterCarriageInput label="Guest book" defaultLines={['Dear Cabin 12,', 'The lake was perfect.']} placeholder="Add a line" style={{ width: 400 }} />
    </DemoStage>
  )
}
