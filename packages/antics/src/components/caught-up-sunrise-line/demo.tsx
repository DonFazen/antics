import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { CaughtUpSunriseLine } from './index'

const MAIL = ['Invoice from Northwind', 'Notes from standup']

export default function Demo() {
  const [unread, setUnread] = useState(0)
  const quiet = { background: 'var(--panel-2)', color: 'var(--fg)', borderColor: 'var(--border)' }

  return (
    <DemoStage>
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--fg)',
          padding: '16px 18px 14px',
          width: 360,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: 6 }}>
          <span>Inbox</span>
          <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 13 }}>{unread} unread</span>
        </div>
        <div style={{ minHeight: 92 }}>
          {MAIL.slice(0, unread).map((subject) => (
            <div key={subject} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', fontSize: 14 }}>
              <span style={{ width: 7, height: 7, borderRadius: 4, background: 'var(--accent)' }} />
              <span style={{ flex: 1 }}>{subject}</span>
              <DemoButton style={{ ...quiet, padding: '3px 10px', fontSize: 12 }} onClick={() => setUnread(unread - 1)}>
                Read
              </DemoButton>
            </div>
          ))}
        </div>
        <CaughtUpSunriseLine caughtUp={unread === 0}>
          <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, paddingTop: 10 }}>
            {unread ? `${unread} to go` : 'You’re all caught up'}
          </div>
        </CaughtUpSunriseLine>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <DemoButton onClick={() => setUnread(0)}>Mark all read</DemoButton>
        <DemoButton style={quiet} onClick={() => setUnread(2)}>
          2 new messages
        </DemoButton>
      </div>
    </DemoStage>
  )
}
