import { DemoButton, DemoCard } from '../../demo-kit'
import { JellyfishPulseDrift } from './index'

export default function Demo() {
  return (
    <JellyfishPulseDrift style={{ width: '100%' }}>
      <div
        style={{
          height: 380,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          padding: '0 24px 44px',
          boxSizing: 'border-box',
          borderRadius: 'inherit',
          background: 'linear-gradient(#1b2457, #120f33 75%, #0c0a22)',
        }}
      >
        <div data-reef style={{ width: 290, maxWidth: '64%' }}>
          <DemoCard title="Quiet hours" style={{ width: '100%' }}>
            <p style={{ margin: '0 0 12px' }}>Notifications are off until morning.</p>
            <DemoButton>Turn back on</DemoButton>
          </DemoCard>
        </div>
      </div>
    </JellyfishPulseDrift>
  )
}
