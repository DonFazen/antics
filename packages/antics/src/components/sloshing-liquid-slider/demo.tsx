import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { SloshingLiquidSlider } from './index'

export default function Demo() {
  const [volume, setVolume] = useState(62)
  const [syrup, setSyrup] = useState(35)
  const row = { display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 } as const
  return (
    <DemoStage>
      <div
        style={{
          width: 380,
          maxWidth: '100%',
          boxSizing: 'border-box',
          padding: 20,
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
        }}
      >
        <label htmlFor="slosh-volume" style={row}>
          <span>Volume</span>
          <span style={{ color: 'var(--muted)' }}>{volume}</span>
        </label>
        <SloshingLiquidSlider id="slosh-volume" value={volume} onChange={(e) => setVolume(+e.target.value)} />
        <label htmlFor="slosh-syrup" style={{ ...row, marginTop: 20 }}>
          <span>Maple syrup</span>
          <span style={{ color: 'var(--muted)' }}>{syrup}</span>
        </label>
        <SloshingLiquidSlider
          id="slosh-syrup"
          liquid="#f0a030"
          step={5}
          value={syrup}
          onChange={(e) => setSyrup(+e.target.value)}
        />
        <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 14 }}>
          Drag fast and let go. Both are native range inputs.
        </div>
      </div>
    </DemoStage>
  )
}
