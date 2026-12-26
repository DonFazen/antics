import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { LaunchTearoffCalendar } from './index'

const teasers = ['It is smaller than you think.', 'It floats.', 'There are two of them.', 'One of them is orange.', 'Tomorrow. Bring snacks.']

export default function Demo() {
  const [round, setRound] = useState(0)
  const [told, setTold] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, padding: 16, gap: 22 }}>
      <LaunchTearoffCalendar days={5} teasers={teasers} resetKey={round}>
        <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>That is all of them</div>
        <DemoButton style={{ background: '#e63946', color: '#fff' }} onClick={() => setTold(true)}>
          {told ? 'We will tell you' : 'Tell me on the day'}
        </DemoButton>
      </LaunchTearoffCalendar>
      <button type="button" onClick={() => setRound(round + 1)} style={{ font: 'inherit', fontSize: 13, color: 'var(--muted)', background: 'none', border: 0, cursor: 'pointer', textDecoration: 'underline' }}>
        Put the pages back
      </button>
    </DemoStage>
  )
}
