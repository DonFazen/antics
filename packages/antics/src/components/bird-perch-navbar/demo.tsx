import { DemoNav, DemoStage } from '../../demo-kit'
import { BirdPerchNavbar } from './index'

export default function Demo() {
  return (
    <DemoStage>
      <BirdPerchNavbar count={4} size={1.2} headroom={96} style={{ width: 480, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </BirdPerchNavbar>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Click above the navbar to drop crumbs.</div>
    </DemoStage>
  )
}
