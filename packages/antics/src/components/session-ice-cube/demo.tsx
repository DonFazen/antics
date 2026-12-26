import { useState } from 'react'
import { DemoNav, DemoStage } from '../../demo-kit'
import { SessionIceCube } from './index'

export default function Demo() {
  const [n, setN] = useState(0)
  const [note, setNote] = useState('Your session is melting. Tap the ice to stay signed in.')
  return (
    <DemoStage style={{ minHeight: 380 }}>
      <SessionIceCube
        seconds={25}
        size={74}
        resetKey={n}
        onKeepAlive={() => setNote('Frozen solid. You are staying signed in.')}
        onExpire={() => setNote('Signed out. Your draft is saved.')}
        onSignIn={() => {
          setN(n + 1)
          setNote('Welcome back.')
        }}
        style={{ width: '100%', maxWidth: 520, marginTop: 60 }}
      >
        <DemoNav items={['Inbox', 'Files', 'Account']} style={{ width: '100%', padding: '16px 18px' }} />
      </SessionIceCube>
      <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 30, textAlign: 'center' }}>{note}</div>
    </DemoStage>
  )
}
