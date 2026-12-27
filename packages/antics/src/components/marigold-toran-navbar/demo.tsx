import { DemoNav, DemoStage } from '../../demo-kit'
import { MarigoldToranNavbar } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', minHeight: 370, gap: 130, paddingTop: 30 }}>
      <MarigoldToranNavbar style={{ width: '100%', maxWidth: 620 }}>
        <DemoNav items={['Home', 'Gifts', 'Visit']} style={{ width: '100%' }} />
      </MarigoldToranNavbar>
      <div data-land="" style={{ width: 380, maxWidth: '88%', padding: 18, boxSizing: 'border-box', borderRadius: 'var(--radius)', background: 'var(--panel)', border: '1px solid var(--border)' }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Welcome in</div>
        <div style={{ color: 'var(--muted)', fontSize: 14 }}>The shop is dressed for the season.</div>
      </div>
    </DemoStage>
  )
}
