import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { PriceTagSlasher } from './index'

export default function Demo() {
  const [sale, setSale] = useState(false)
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 40 }}>
      <DemoCard title="Pro plan" style={{ width: 280, paddingBottom: 94 }}>
        <div style={{ marginBottom: 14 }}>Unlimited projects and priority support. Swipe across the tag to slash the price.</div>
        <PriceTagSlasher was="$49" now="$29" onSlash={setSale}>
          <DemoButton style={{ width: 200 }}>{sale ? 'Upgrade for $29' : 'Upgrade for $49'}</DemoButton>
        </PriceTagSlasher>
      </DemoCard>
    </DemoStage>
  )
}
