import { DemoStage } from '../../demo-kit'
import { RangoliSymmetryDoodle } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ padding: 14 }}>
      <RangoliSymmetryDoodle height={312} style={{ maxWidth: 640 }}>
        <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--muted)', paddingBottom: 6 }}>Nothing here yet. Make something while you wait.</div>
      </RangoliSymmetryDoodle>
    </DemoStage>
  )
}
