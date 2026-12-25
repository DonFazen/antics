import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { BoBingDiceBowl } from './index'

export default function Demo() {
  const [throws, setThrows] = useState(0)
  const [best, setBest] = useState('Erju')
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 44 }}>
      <BoBingDiceBowl trigger={throws} onRoll={(_, rank) => rank && setBest(rank)}>
        <DemoCard title="Mooncake game night">
          <p style={{ margin: '0 0 12px' }}>Last prize: {best}. Fours are lucky.</p>
          <DemoButton onClick={() => setThrows((n) => n + 1)}>Throw the dice</DemoButton>
        </DemoCard>
      </BoBingDiceBowl>
    </DemoStage>
  )
}
