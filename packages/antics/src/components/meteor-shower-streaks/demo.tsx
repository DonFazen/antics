import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { MeteorShowerStreaks } from './index'

export default function Demo() {
  const [wishes, setWishes] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-end', paddingBottom: 40 }}>
      <MeteorShowerStreaks onWish={setWishes} style={{ width: 460, maxWidth: '100%' }}>
        <DemoCard title="Perseids tonight" style={{ width: '100%', borderRadius: 8 }}>
          Best after midnight, looking north-east. {wishes ? `Wishes made: ${wishes}.` : 'Make a wish.'}
        </DemoCard>
      </MeteorShowerStreaks>
    </DemoStage>
  )
}
