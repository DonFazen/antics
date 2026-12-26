import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { PopcornKernelClick } from './index'

export default function Demo() {
  return (
    <PopcornKernelClick style={{ width: '100%' }}>
      <DemoStage style={{ minHeight: 380, paddingBottom: 110 }}>
        <DemoCard title="Friday night film club" style={{ textAlign: 'center' }}>
          Doors at seven, lights down at half past.
          <div style={{ marginTop: 14 }}>
            <DemoButton>Get tickets</DemoButton>
          </div>
        </DemoCard>
      </DemoStage>
    </PopcornKernelClick>
  )
}
