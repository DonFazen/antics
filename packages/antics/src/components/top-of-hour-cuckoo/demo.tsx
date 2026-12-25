import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { TopOfHourCuckoo } from './index'

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <DemoStage style={{ paddingTop: 64 }}>
      <TopOfHourCuckoo open={open} onOpenChange={setOpen} strikes={3} style={{ color: 'var(--fg)', maxWidth: '100%' }}>
        <DemoCard title="Design review" style={{ width: 320 }}>
          Starts at the top of the hour in Room 4. Bring the latest mock-ups and one thing you would cut.
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <DemoButton style={{ padding: '6px 12px' }}>Join</DemoButton>
            <DemoButton style={{ padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}>Snooze</DemoButton>
          </div>
        </DemoCard>
      </TopOfHourCuckoo>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span>Click the hatch on the card, or</span>
        <DemoButton
          onClick={() => setOpen((v) => !v)}
          style={{ padding: '6px 12px', background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        >
          {open ? 'Shut the hatch' : 'Strike three'}
        </DemoButton>
        <span>then click the bird.</span>
      </div>
    </DemoStage>
  )
}
