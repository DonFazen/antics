import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { FlytrapSnapCorner } from './index'

export default function Demo() {
  const [fed, setFed] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 40 }}>
      <FlytrapSnapCorner size={1.25} onCatch={setFed} style={{ width: 340, maxWidth: '100%' }}>
        <DemoCard title="Greenhouse" style={{ width: '100%' }}>
          The fly follows your cursor. Lead it to the plant in the corner.
          <div style={{ marginTop: 10, color: 'var(--fg)' }}>Flies eaten: {fed}</div>
        </DemoCard>
      </FlytrapSnapCorner>
    </DemoStage>
  )
}
