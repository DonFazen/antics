import { DemoCard, DemoNav, DemoStage } from '../../demo-kit'
import { NavbarIcicleRow } from './index'

const DROP = 88

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 52 }}>
      {/* the stage gap is 16, so the card's top edge sits exactly DROP below the navbar */}
      <NavbarIcicleRow drop={DROP} style={{ width: 460, maxWidth: '100%', marginBottom: DROP - 16 }}>
        <DemoNav style={{ width: '100%' }} />
      </NavbarIcicleRow>
      <DemoCard title="Cold snap" style={{ width: 460 }}>
        −9° overnight and the heating in the server room is off. Mind your head under the navbar.
      </DemoCard>
    </DemoStage>
  )
}
