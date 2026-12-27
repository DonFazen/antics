import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { OwlWatchEyes } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-end', height: 380, paddingBottom: 30 }}>
      <OwlWatchEyes style={{ width: 440, maxWidth: '100%' }}>
        <DemoCard title="Night shift" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Two backups running. All quiet so far.</span>
            <DemoButton>View log</DemoButton>
          </div>
        </DemoCard>
      </OwlWatchEyes>
    </DemoStage>
  )
}
