import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SubmitButtonPaperPlane } from './index'

export default function Demo() {
  const [sent, setSent] = useState(0)
  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(0), 2600)
    return () => clearTimeout(id)
  }, [sent])
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 34 }}>
      <DemoCard title="Write to us" style={{ width: 380 }}>
        <textarea
          aria-label="Message"
          defaultValue="Hello from the third floor!"
          style={{ width: '100%', boxSizing: 'border-box', height: 74, resize: 'none', font: 'inherit', color: 'var(--fg)', background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 10, padding: 12, margin: '4px 0 12px' }}
        />
        <SubmitButtonPaperPlane>
          <DemoButton onClick={() => setSent((n) => n + 1)} style={{ width: 130, ...(sent ? { background: '#3fbf7f', color: '#06281a' } : null) }}>
            {sent ? 'Sent' : 'Send'}
          </DemoButton>
        </SubmitButtonPaperPlane>
      </DemoCard>
    </DemoStage>
  )
}
