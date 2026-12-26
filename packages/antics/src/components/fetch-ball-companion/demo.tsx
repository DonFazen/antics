import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { FetchBallCompanion } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  return (
    <FetchBallCompanion onFetch={setN} style={{ width: '100%' }}>
      <DemoStage style={{ minHeight: 380, padding: '20px 24px 120px' }}>
        <div data-solid="" style={{ borderRadius: 12 }}>
          <DemoCard title="Paws & Co">
            {n ? `Good dog. ${n} ${n === 1 ? 'throw' : 'throws'} brought back.` : 'Dog walking, twice a day, rain or shine.'}
            <div style={{ marginTop: 14 }}>
              <DemoButton>Book a walk</DemoButton>
            </div>
          </DemoCard>
        </div>
      </DemoStage>
    </FetchBallCompanion>
  )
}
