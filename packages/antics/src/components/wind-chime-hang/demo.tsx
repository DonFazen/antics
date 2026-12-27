import { useState } from 'react'
import { DemoButton, DemoNav, DemoStage } from '../../demo-kit'
import { WindChimeHang } from './index'

export default function Demo() {
  const [sound, setSound] = useState(false)
  return (
    <DemoStage style={{ minHeight: 380, justifyContent: 'flex-start', paddingTop: 30 }}>
      <WindChimeHang sound={sound} style={{ width: 520, maxWidth: '100%' }}>
        <DemoNav items={['Classes', 'Visit']} style={{ width: '100%' }} />
      </WindChimeHang>
      <DemoButton onClick={() => setSound((v) => !v)} aria-pressed={sound} style={{ marginTop: 'auto', alignSelf: 'flex-end' }}>
        Sound {sound ? 'on' : 'off'}
      </DemoButton>
    </DemoStage>
  )
}
