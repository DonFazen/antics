import { DemoButton, DemoStage } from '../../demo-kit'
import { PuddleSplashFooter } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 0, justifyContent: 'flex-end', overflow: 'hidden' }}>
      <PuddleSplashFooter
        style={{ width: '100%', maxWidth: 720 }}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 24px', fontSize: 13, color: 'var(--muted)' }}>
            <span>Harbour Walks</span>
            <span>Routes · Tides · Contact</span>
          </div>
        }
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center', gap: 20, padding: '0 24px 4px' }}>
          <div style={{ flex: '1 1 200px', maxWidth: 300, background: 'linear-gradient(135deg,#ff9a5a,#ff5c7c)', color: '#fff', borderRadius: 16, padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Walk it anyway</div>
            <div style={{ fontSize: 14, marginTop: 4 }}>Boots on, five miles, soup at the end.</div>
          </div>
          <DemoButton style={{ padding: '16px 26px', fontSize: 16 }}>Join Sunday</DemoButton>
        </div>
      </PuddleSplashFooter>
    </DemoStage>
  )
}
