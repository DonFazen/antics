import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { FirecrackerStringPop } from './index'

export default function Demo() {
  const [fired, setFired] = useState(0)
  // set the first string off by itself so there is something to sweep
  useEffect(() => {
    const id = setTimeout(() => setFired(1), 700)
    return () => clearTimeout(id)
  }, [])
  return (
    <DemoStage style={{ justifyContent: 'flex-end', paddingBottom: 76 }}>
      <FirecrackerStringPop trigger={fired}>
        <DemoCard title="Year of plenty" style={{ width: 'min(300px, 68vw)' }}>
          <p style={{ margin: '0 0 12px' }}>Out with the old, in with a bang.</p>
          <DemoButton onClick={() => setFired((n) => n + 1)}>Light the fuse</DemoButton>
        </DemoCard>
      </FirecrackerStringPop>
    </DemoStage>
  )
}
