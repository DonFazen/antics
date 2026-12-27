import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PetRockPaperweight } from './index'

const NOTES = [
  ['Invoice 204', 'Due Friday. Really this time.', '#fff3c4'],
  ['Soup recipe', 'Leeks, potatoes, patience.', '#d9f2ff'],
  ['Band names', 'The Damp Socks. Gravel.', '#ffe0e6'],
]

export default function Demo() {
  const [gust, setGust] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, padding: '16px 24px 20px', overflow: 'hidden' }}>
      <PetRockPaperweight gustKey={gust} style={{ width: 580, maxWidth: '100%', height: 330 }}>
        <div style={{ height: 330, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14, paddingTop: 48 }}>
            {NOTES.map(([title, body, color]) => (
              <div key={title} data-paper="" style={{ minHeight: 132, boxSizing: 'border-box', padding: 14, background: color, color: '#2c2a35', borderRadius: 3, boxShadow: '0 6px 14px #0006', fontSize: 14, lineHeight: 1.45 }}>
                <b style={{ display: 'block', fontSize: 16, marginBottom: 6 }}>{title}</b>
                {body}
              </div>
            ))}
          </div>
          <div>
            <DemoButton onClick={() => setGust(gust + 1)}>Open the window</DemoButton>
          </div>
        </div>
      </PetRockPaperweight>
    </DemoStage>
  )
}
