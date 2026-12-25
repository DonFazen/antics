import { DemoNav, DemoStage } from '../../demo-kit'
import { PapelPicadoHeader } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 64, gap: 96 }}>
      <PapelPicadoHeader style={{ width: 460, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </PapelPicadoHeader>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Click a banner to cut a new pattern</div>
    </DemoStage>
  )
}
