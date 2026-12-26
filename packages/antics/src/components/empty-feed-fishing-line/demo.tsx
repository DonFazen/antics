import { useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { EmptyFeedFishingLine } from './index'

const SAID = { fish: 'Fresh from the feed: 2 new posts.', boot: 'Just an old boot. No new posts.', can: 'Only a tin can. No new posts.', duck: 'A rubber duck! Still no new posts.' }

export default function Demo() {
  const [waiting, setWaiting] = useState(0)
  const [said, setSaid] = useState('Cast a line to check for posts.')
  return (
    <DemoStage style={{ minHeight: 380, padding: 16 }}>
      <EmptyFeedFishingLine
        waiting={waiting}
        onCatch={(what) => {
          setSaid(SAID[what])
          if (what === 'fish') setWaiting(0)
        }}
        style={{ width: '100%', maxWidth: 620 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 20, fontWeight: 700 }}>Quiet in here</div>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 3 }}>{said}</div>
          </div>
          <DemoButton onClick={() => setWaiting(waiting ? 0 : 2)}>{waiting ? 'Nobody posts' : 'Someone posts'}</DemoButton>
        </div>
      </EmptyFeedFishingLine>
    </DemoStage>
  )
}
