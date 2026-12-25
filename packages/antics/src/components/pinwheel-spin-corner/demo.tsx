import { DemoCard, DemoStage } from '../../demo-kit'
import { PinwheelSpinCorner } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ paddingTop: 96 }}>
      <PinwheelSpinCorner at={[0.07, 0.5, 0.93]} style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard title="Garden party, Saturday" style={{ width: '100%' }}>
          Breezy, 21° and dry until the evening. Bring a jumper and something to share. Swipe past the pinwheels to
          check the wind.
        </DemoCard>
      </PinwheelSpinCorner>
    </DemoStage>
  )
}
