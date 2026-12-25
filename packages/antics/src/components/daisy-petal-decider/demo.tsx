import { DemoStage } from '../../demo-kit'
import { DaisyPetalDecider } from './index'

export default function Demo() {
  return (
    <DemoStage style={{ justifyContent: 'flex-start', paddingTop: 64, gap: 0 }}>
      <DaisyPetalDecider labels={['Loves me', 'Loves me not']}>
        <div
          style={{
            width: 76,
            height: 76,
            borderRadius: '50%',
            background: 'var(--panel-2)',
            border: '1px solid var(--border)',
            color: 'var(--fg)',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 700,
            fontSize: 22,
          }}
        >
          AK
        </div>
      </DaisyPetalDecider>
      <div style={{ marginTop: 96, color: 'var(--muted)', fontSize: 13 }}>Pluck the petals. The last one decides.</div>
    </DemoStage>
  )
}
