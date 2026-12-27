import { DemoCard, DemoStage } from '../../demo-kit'
import { DaylightHourglassFlip } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 44 }}>
      <DaylightHourglassFlip style={{ width: 420, maxWidth: '100%' }}>
        <DemoCard title="Evening walk" style={{ width: '100%' }}>
          Along the canal and back, about an hour. Best done while it is light.
        </DemoCard>
      </DaylightHourglassFlip>
    </DemoStage>
  )
}
