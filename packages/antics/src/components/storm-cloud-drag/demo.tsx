import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { StormCloudDrag } from './index'

const plants = ['Basil', 'Fern', 'Tomato']
const leaf = { position: 'absolute', width: 11, height: 6, background: '#5fae5a', borderRadius: '0 100% 0 100%' } as const

export default function Demo() {
  const [water, setWater] = useState([10, 0, 0])
  const rainOn = (el: Element) => {
    const i = Number((el as HTMLElement).dataset.rain)
    setWater((w) => w.map((v, j) => (j === i ? Math.min(100, v + 5) : v)))
  }
  return (
    <DemoStage>
      <StormCloudDrag start={[0.17, 0.2]} onWater={rainOn} style={{ width: 480, maxWidth: '100%' }}>
        <div style={{ height: 272, display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          {plants.map((name, i) => (
            <div
              key={name}
              data-rain={i}
              style={{
                flex: 1,
                minWidth: 0,
                boxSizing: 'border-box',
                padding: 12,
                background: 'var(--panel)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--fg)',
                fontSize: 13,
              }}
            >
              {/* the plant grows as its card is watered */}
              <div style={{ height: 52, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                <div
                  style={{
                    position: 'relative',
                    width: 3,
                    height: 8 + water[i] * 0.4,
                    background: '#5fae5a',
                    borderRadius: 2,
                    transition: 'height .4s',
                  }}
                >
                  <span style={{ ...leaf, left: 3, top: 0 }} />
                  <span style={{ ...leaf, right: 3, top: 5, transform: 'scaleX(-1)' }} />
                  {water[i] > 55 && <span style={{ ...leaf, left: 3, top: 16 }} />}
                </div>
              </div>
              <div style={{ fontWeight: 600, margin: '8px 0 6px' }}>{name}</div>
              <div style={{ height: 5, borderRadius: 3, background: 'var(--panel-2)', overflow: 'hidden' }}>
                <div style={{ width: `${water[i]}%`, height: '100%', background: '#6fb4ff', transition: 'width .3s' }} />
              </div>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 6 }}>
                {water[i] < 30 ? 'Thirsty' : water[i] < 100 ? 'Drinking' : 'Happy'}
              </div>
            </div>
          ))}
        </div>
      </StormCloudDrag>
    </DemoStage>
  )
}
