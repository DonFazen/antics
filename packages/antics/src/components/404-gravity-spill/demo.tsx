import { DemoButton, DemoStage } from '../../demo-kit'
import { GravitySpill404 } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 0, alignItems: 'stretch' }}>
      <GravitySpill404 style={{ height: 380 }}>
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <svg width="86" height="86" viewBox="0 0 86 86" aria-hidden="true">
              <circle cx="37" cy="37" r="27" fill="#7ab8ff33" stroke="#7ab8ff" strokeWidth="8" />
              <path d="M58 58 78 78" stroke="#ffb74a" strokeWidth="13" strokeLinecap="round" />
              <path d="M22 34a16 16 0 0 1 13-13" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
            </svg>
            <span style={{ fontSize: 112, fontWeight: 900, lineHeight: 1, letterSpacing: -3, color: 'var(--accent)' }}>404</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, margin: '10px 0 8px' }}>This page fell off the shelf</div>
          <div style={{ color: 'var(--muted)', fontSize: 16, maxWidth: 420 }}>We looked behind the sofa and under the rug, but it is not here. Try one of these instead.</div>
          <div style={{ display: 'flex', gap: 14, marginTop: 20 }}>
            <DemoButton>Go home</DemoButton>
            <DemoButton style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}>Search</DemoButton>
          </div>
        </div>
      </GravitySpill404>
    </DemoStage>
  )
}
