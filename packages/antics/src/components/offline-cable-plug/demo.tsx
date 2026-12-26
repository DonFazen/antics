import { useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { OfflineCablePlug } from './index'

export default function Demo() {
  const [online, setOnline] = useState(false)
  const [tries, setTries] = useState(0)
  return (
    <DemoStage style={{ minHeight: 380, padding: 16 }}>
      <OfflineCablePlug online={online} onRetry={() => setTries((n) => n + 1)} style={{ width: '100%', maxWidth: 520 }}>
        <DemoCard title={online ? 'Back online' : 'You are offline'} style={{ width: '100%' }}>
          {online ? 'Everything is up to date.' : tries ? `Still nothing after ${tries} ${tries > 1 ? 'tries' : 'try'}. Your changes are saved here.` : 'Your changes are saved here and will sync later.'}
        </DemoCard>
      </OfflineCablePlug>
      <DemoButton onClick={() => setOnline(!online)}>{online ? 'Drop the network' : 'Bring the network back'}</DemoButton>
    </DemoStage>
  )
}
