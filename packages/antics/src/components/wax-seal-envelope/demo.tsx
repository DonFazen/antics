import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { WaxSealEnvelope } from './index'

export default function Demo() {
  const [letter, setLetter] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <WaxSealEnvelope key={letter} address="For Imani" style={{ width: 380, maxWidth: '100%', minHeight: 250 }}>
        <div style={{ boxSizing: 'border-box', padding: '22px 26px', borderRadius: 10, background: '#fffaf0', color: '#40301c', boxShadow: '0 10px 30px rgba(0,0,0,.35)', font: '15px/1.6 Georgia,serif' }}>
          <b style={{ fontSize: 19 }}>Dinner on Saturday?</b>
          <p style={{ margin: '8px 0 14px' }}>The little place by the canal has a table at eight. Wear the green coat. I will bring the terrible puns.</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <i>Yours, Teo</i>
            <DemoButton onClick={() => setLetter(letter + 1)} style={{ background: '#b3202c', color: '#fff' }}>
              Seal it again
            </DemoButton>
          </div>
        </div>
      </WaxSealEnvelope>
    </DemoStage>
  )
}
