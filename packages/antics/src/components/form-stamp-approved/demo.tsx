import { useState, type CSSProperties } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { FormStampApproved } from './index'

const field: CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  font: 'inherit',
  fontSize: 14,
  color: 'var(--fg)',
  background: 'var(--panel-2)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '8px 10px',
  marginBottom: 10,
}

export default function Demo() {
  const [win, setWin] = useState({ stamped: true, n: 0 })

  return (
    <DemoStage>
      <FormStampApproved stamped={win.stamped} trigger={win.n} at={[0.7, 0.8]} style={{ width: 320, maxWidth: '100%' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setWin({ stamped: true, n: win.n + 1 })
          }}
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--fg)',
            padding: '16px 18px 18px',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Create your account</div>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 14 }}>Two fields and you are in.</div>
          <input aria-label="Name" defaultValue="Ada Lovelace" style={field} />
          <input aria-label="Email" defaultValue="ada@example.com" style={field} />
          <DemoButton type="submit" style={{ marginTop: 4 }}>
            Sign up
          </DemoButton>
        </form>
      </FormStampApproved>
      <DemoButton
        style={{ background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }}
        onClick={() => setWin({ ...win, stamped: false })}
      >
        Start over
      </DemoButton>
    </DemoStage>
  )
}
