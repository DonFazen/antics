import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { WishboneSnapDecider } from './index'

const quiet = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)', width: 130 }

export default function Demo() {
  const [pick, setPick] = useState('')
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 56, gap: 22 }}>
      <WishboneSnapDecider onPick={(side) => setPick(side === 'left' ? 'Pumpkin pie' : 'Pecan pie')}>
        <div style={{ display: 'flex', gap: 10 }}>
          <DemoButton style={quiet}>Pumpkin pie</DemoButton>
          <DemoButton style={quiet}>Pecan pie</DemoButton>
        </div>
      </WishboneSnapDecider>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>{pick ? `The wishbone says: ${pick}` : 'Cannot decide? Pull one end of the wishbone'}</div>
    </DemoStage>
  )
}
