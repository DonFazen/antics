import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { PlateSmashDoorstep } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <DemoStage>
      <PlateSmashDoorstep onSmash={setN}>
        <DemoCard title="Number 12, the blue door" style={{ width: 290, minHeight: 150 }}>
          {n ? `${n} plate${n > 1 ? 's' : ''} of good luck for the new year.` : 'Good friends live here. Throw them a plate.'}
        </DemoCard>
      </PlateSmashDoorstep>
    </DemoStage>
  )
}
