import { DemoStage } from '../../demo-kit'
import { WipeFoggyPane } from './index'

export default function Demo() {
  return (
    <DemoStage>
      <WipeFoggyPane radius={16} style={{ width: 440, maxWidth: '100%' }}>
        <div
          style={{
            height: 236,
            boxSizing: 'border-box',
            padding: 22,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            gap: 4,
            borderRadius: 16,
            border: '1px solid var(--border)',
            color: '#fff',
            // a winter sunrise behind the glass: low sun, far hills, cold sky
            background:
              'radial-gradient(circle at 74% 56%, #fff3c9 0 20px, rgba(255,214,140,.55) 21px, transparent 70px), ' +
              'radial-gradient(120% 60% at 20% 118%, #1c2440 0 60%, transparent 61%), ' +
              'radial-gradient(110% 55% at 85% 122%, #252e52 0 60%, transparent 61%), ' +
              'linear-gradient(180deg, #17213f 0%, #40518a 42%, #e58f6c 74%, #f7c98f 100%)',
          }}
        >
          <div style={{ fontSize: 13, opacity: 0.85 }}>Cabin window · 06:40</div>
          <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.15 }}>Good morning.</div>
          <div style={{ fontSize: 14, opacity: 0.9 }}>−3° outside. The kettle is on.</div>
        </div>
      </WipeFoggyPane>
    </DemoStage>
  )
}
