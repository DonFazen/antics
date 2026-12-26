import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { AnniversaryCakeSliceShare } from './index'

const TEAM = [
  ['Mara', '#ff9f68'],
  ['Teo', '#5ec5b6'],
  ['Juno', '#9d8cff'],
  ['Omar', '#f06a9b'],
]

export default function Demo() {
  const [eaten, setEaten] = useState<Record<string, number>>({})
  return (
    <DemoStage style={{ padding: 20 }}>
      <AnniversaryCakeSliceShare
        onEat={(el) => {
          const who = el.textContent ?? ''
          setEaten((e) => ({ ...e, [who]: (e[who] ?? 0) + 1 }))
        }}
        style={{ width: 420, maxWidth: '100%' }}
      >
        <div style={{ textAlign: 'center', fontWeight: 700, marginBottom: 14 }}>Five years of Paperboat today</div>
        <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 26 }}>
          {TEAM.map(([name, color]) => (
            <div key={name} style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--muted)' }}>
              <div data-guest="" style={{ width: 58, height: 58, borderRadius: '50%', background: color, color: '#1a1424', fontWeight: 700, fontSize: 14, display: 'grid', placeItems: 'center', marginBottom: 5 }}>
                {name}
              </div>
              {eaten[name] ? `${eaten[name]} slice${eaten[name] > 1 ? 's' : ''}` : 'hungry'}
            </div>
          ))}
        </div>
      </AnniversaryCakeSliceShare>
    </DemoStage>
  )
}
