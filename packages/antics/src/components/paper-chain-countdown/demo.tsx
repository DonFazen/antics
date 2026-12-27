import { useState } from 'react'
import { DemoButton, DemoNav, DemoStage } from '../../demo-kit'
import { PaperChainCountdown } from './index'

export default function Demo() {
  const [again, setAgain] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'space-between' }}>
      <PaperChainCountdown days={17} resetKey={again} style={{ width: 560, maxWidth: '100%' }}>
        <DemoNav items={['Shop', 'Gifts', 'Orders']} style={{ width: '100%' }} />
      </PaperChainCountdown>
      <DemoButton onClick={() => setAgain(again + 1)}>Hang it up again</DemoButton>
    </DemoStage>
  )
}
