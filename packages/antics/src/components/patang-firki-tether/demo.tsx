import { DemoButton, DemoStage } from '../../demo-kit'
import { PatangFirkiTether } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 40 }}>
      <PatangFirkiTether>
        <DemoButton style={{ minWidth: 190 }}>Happy Sankranti</DemoButton>
      </PatangFirkiTether>
    </DemoStage>
  )
}
