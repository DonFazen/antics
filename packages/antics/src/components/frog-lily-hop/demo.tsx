import type { CSSProperties } from 'react'
import { DemoCard } from '../../demo-kit'
import { FrogLilyHop } from './index'

const at = (left: string, top: number): CSSProperties => ({ position: 'absolute', left, top, width: '27%' })
const card: CSSProperties = { width: '100%', padding: '12px 14px' }

export default function Demo() {
  return (
    <FrogLilyHop style={{ width: '100%' }}>
      <div style={{ position: 'relative', height: 380, borderRadius: 'inherit', overflow: 'hidden', background: 'linear-gradient(#16322f, #123b45 78%, #1d5f70)' }}>
        <div data-pad style={at('5%', 236)}>
          <DemoCard title="Today" style={card}>
            3 tasks
          </DemoCard>
        </div>
        <div data-pad style={at('37%', 160)}>
          <DemoCard title="Next" style={card}>
            5 tasks
          </DemoCard>
        </div>
        <div data-pad style={at('68%', 252)}>
          <DemoCard title="Later" style={card}>
            12 tasks
          </DemoCard>
        </div>
      </div>
    </FrogLilyHop>
  )
}
