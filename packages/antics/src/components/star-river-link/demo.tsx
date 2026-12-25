import { useState } from 'react'
import { DemoNav, DemoStage } from '../../demo-kit'
import { StarRiverLink } from './index'

export default function Demo() {
  const [best, setBest] = useState(0)
  return (
    <DemoStage style={{ paddingTop: 110 }}>
      <StarRiverLink style={{ width: 460, maxWidth: '100%' }} onLink={(n) => setBest((b) => Math.max(b, n))}>
        <DemoNav style={{ width: '100%' }} />
      </StarRiverLink>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>
        {best ? `Longest crossing: ${best} stars` : 'Join the two bright stars across the river.'}
      </div>
    </DemoStage>
  )
}
