import { useState } from 'react'
import { ToppleAvatarStack } from './index'

const PEOPLE = ['Ines Moreau', 'Tom Okafor', 'Mei Tanaka', 'Raj Patel', 'Lena Vogt', 'Sam Reyes'].map((name) => ({ name }))

export default function Demo() {
  const [who, setWho] = useState(-1)
  return (
    <div style={{ width: '100%', height: 380, boxSizing: 'border-box', padding: '34px 20px 0', textAlign: 'center' }}>
      <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--fg)' }}>Meet the harbour team</div>
      <div style={{ marginTop: 6, fontSize: 14, color: 'var(--muted)' }}>{who < 0 ? 'Six people, one very small office.' : PEOPLE[who].name}</div>
      <ToppleAvatarStack people={PEOPLE} onSelect={setWho} style={{ paddingTop: 130, borderBottom: '3px solid var(--border)' }} />
    </div>
  )
}
