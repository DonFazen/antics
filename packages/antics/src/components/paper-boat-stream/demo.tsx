import { DemoStage } from '../../demo-kit'
import { PaperBoatStream } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ minHeight: 380, paddingBottom: 74, justifyContent: 'flex-end' }}>
      <PaperBoatStream style={{ width: 560, maxWidth: 'calc(100% - 40px)' }}>
        <div style={{ paddingBottom: 78 }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>Rainy day reading</div>
          <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6, maxWidth: 380 }}>Six short stories for an afternoon by the window, picked by our editors.</div>
        </div>
      </PaperBoatStream>
    </DemoStage>
  )
}
