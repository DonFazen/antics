import type { CSSProperties } from 'react'
import { DemoCard } from '../../demo-kit'
import { FishSchoolBoids } from './index'

const sea: CSSProperties = {
  position: 'relative',
  height: 380,
  borderRadius: 'inherit',
  overflow: 'hidden',
  background: 'linear-gradient(#17486b, #0c2440 70%, #0a1a30)',
}

export default function Demo() {
  return (
    <FishSchoolBoids style={{ width: '100%' }}>
      <div style={sea}>
        <div data-reef style={{ position: 'absolute', left: '9%', top: 74, width: 'min(38%, 230px)' }}>
          <DemoCard title="Reef report" style={{ width: '100%' }}>
            Clear water, 24 °C
          </DemoCard>
        </div>
        <div data-reef style={{ position: 'absolute', right: '9%', bottom: 58, width: 'min(38%, 230px)' }}>
          <DemoCard title="Next dive" style={{ width: '100%' }}>
            Saturday, 09:30
          </DemoCard>
        </div>
      </div>
    </FishSchoolBoids>
  )
}
