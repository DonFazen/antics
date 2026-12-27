import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { SteinFoamProgress } from './index'

export default function Demo() {
  const [value, setValue] = useState(0.6)
  const full = value >= 1
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 20, minHeight: 376, gap: 26 }}>
      <SteinFoamProgress value={value} size={170} label="Barrels delivered" />
      <DemoButton onClick={() => setValue(full ? 0.2 : Math.min(1, value + 0.2))}>{full ? 'New round' : 'Pour more'}</DemoButton>
    </DemoStage>
  )
}
