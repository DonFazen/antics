import { useState } from 'react'
import { DemoStage } from '../../demo-kit'
import { RollingMarbleRadio } from './index'

const ROASTS = { light: 'Bright, a little lemony', medium: 'Round, with toffee', dark: 'Smoky, stands up to milk', decaf: 'All flavour, no jitters' }

export default function Demo() {
  const [roast, setRoast] = useState<keyof typeof ROASTS>('light')
  return (
    <DemoStage style={{ minHeight: 380, gap: 30, color: 'var(--fg)' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>How do you like your roast?</div>
        <div style={{ marginTop: 5, fontSize: 14, color: 'var(--muted)' }}>{ROASTS[roast]}</div>
      </div>
      <RollingMarbleRadio
        aria-label="Roast"
        value={roast}
        onChange={(v) => setRoast(v as keyof typeof ROASTS)}
        options={[
          { value: 'light', label: 'Light' },
          { value: 'medium', label: 'Medium' },
          { value: 'dark', label: 'Dark' },
          { value: 'decaf', label: 'Decaf' },
        ]}
      />
    </DemoStage>
  )
}
