import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { AnniversaryTreeRings } from './index'

const SINCE = 2020
const START = 6

export default function Demo() {
  const [years, setYears] = useState(START)
  const quiet = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '24px 22px 18px',
          width: 380,
          maxWidth: '100%',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <AnniversaryTreeRings years={years} since={SINCE} size={128} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 17 }}>Mira Okafor</div>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>Member since {SINCE}</div>
          <div style={{ fontSize: 13, marginTop: 12 }}>
            {years === START ? `${years} years with us` : `Happy anniversary: ${years} years`}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => setYears(Math.min(years + 1, 30))}>One more year</DemoButton>
        <DemoButton style={quiet} onClick={() => setYears(START)}>
          Reset
        </DemoButton>
      </div>
    </DemoStage>
  )
}
