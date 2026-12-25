import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { AdventDoorGrid } from './index'

const nth = (n: number) => n + (n > 3 && n < 21 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'))

export default function Demo() {
  // The real date during Advent; the rest of the year, play as if it were the 17th.
  const [day] = useState(() => {
    const now = new Date()
    return now.getMonth() === 11 && now.getDate() <= 24 ? now.getDate() : 0
  })
  const [note, setNote] = useState(day ? `Today is the ${nth(day)}. Open a door.` : "Let's say it is the 17th. Open a door.")
  return (
    <DemoStage style={{ padding: 16 }}>
      <DemoCard title="December" style={{ width: 340, padding: 16 }}>
        <div style={{ marginBottom: 12, fontSize: 13 }}>{note}</div>
        <AdventDoorGrid
          day={day || 17}
          defaultOpen={[3, 8, 12]}
          onOpen={(n) => setNote(`You opened door ${n}.`)}
          onLocked={(n) => setNote(`Door ${n} is still locked. No peeking.`)}
        />
      </DemoCard>
    </DemoStage>
  )
}
