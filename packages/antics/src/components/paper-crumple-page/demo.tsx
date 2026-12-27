import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { PaperCrumplePage } from './index'

export default function Demo() {
  const [open, setOpen] = useState(true)
  return (
    <DemoStage style={{ minHeight: 380, padding: '20px 24px', overflow: 'hidden' }}>
      <PaperCrumplePage open={open} onOpenChange={setOpen} style={{ width: 560, maxWidth: '100%' }}>
        <div style={{ height: 316, boxSizing: 'border-box', padding: '26px 28px', background: '#fbf8ef', color: '#2b2a33', overflow: 'hidden' }}>
          <div style={{ fontSize: 13, color: '#8a8576' }}>Draft 14</div>
          <h2 style={{ margin: '4px 0 10px', fontSize: 28, fontWeight: 800 }}>Our bold new strategy</h2>
          <p style={{ margin: '0 0 18px', lineHeight: 1.6, maxWidth: 420 }}>
            We will do more of the good things and fewer of the bad things, starting some time in spring, probably.
          </p>
          <DemoButton onClick={() => setOpen(!open)}>{open ? 'Iron it flat' : 'Turn into paper'}</DemoButton>
        </div>
      </PaperCrumplePage>
    </DemoStage>
  )
}
