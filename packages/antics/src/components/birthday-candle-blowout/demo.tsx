import { useState } from 'react'
import { DemoCard, DemoStage } from '../../demo-kit'
import { BirthdayCandleBlowout } from './index'

export default function Demo() {
  const [wishes, setWishes] = useState(0)
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 48 }}>
      <BirthdayCandleBlowout onWish={() => setWishes((n) => n + 1)} style={{ width: 400, maxWidth: '100%' }}>
        <DemoCard style={{ width: '100%', padding: '34px 20px 20px' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(140deg,#ff8fab,#7b6cff)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700, flex: 'none' }}>
              NR
            </div>
            <div>
              <div style={{ color: 'var(--fg)', fontWeight: 700, fontSize: 16 }}>Nila Rowan</div>
              {wishes ? `${wishes} wish${wishes > 1 ? 'es' : ''} made. No telling.` : 'It is her birthday today'}
            </div>
          </div>
        </DemoCard>
      </BirthdayCandleBlowout>
    </DemoStage>
  )
}
