import { DemoStage } from '../../demo-kit'
import { BrowseLazySusan } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 620 }} onClick={(e) => (e.target as Element).closest('a') && e.preventDefault()}>
        <BrowseLazySusan>
          <div style={{ fontSize: 21, fontWeight: 700 }}>No recipes for “pinapple”</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>Something else from the kitchen?</div>
        </BrowseLazySusan>
      </div>
    </DemoStage>
  )
}
