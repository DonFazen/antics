import { DemoStage } from '../../demo-kit'
import { TrickTreatDoor } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 34, minHeight: 370 }}>
      <TrickTreatDoor size={150} />
    </DemoStage>
  )
}
