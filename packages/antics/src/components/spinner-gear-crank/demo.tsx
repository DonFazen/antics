import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SpinnerGearCrank } from './index'

/** A fake job: loads for a while, shows the result for a few seconds, then starts over. */
function useJob(seconds: number): [boolean, () => void] {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setDone(!done), done ? 5000 : seconds * 1000)
    return () => clearTimeout(id)
  }, [done, seconds])
  return [done, () => setDone(!done)]
}

export default function Demo() {
  const [done, toggle] = useJob(16)
  return (
    <DemoStage>
      <DemoCard style={{ width: 340, textAlign: 'center' }}>
        <div style={{ height: 236, display: 'grid', placeItems: 'center' }}>
          <SpinnerGearCrank done={done} label="Building the site">
            <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--fg)' }}>Build passed</div>
            <div style={{ marginTop: 6 }}>148 pages, no warnings</div>
          </SpinnerGearCrank>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Live now' : 'Building the site'}</span>
          <DemoButton onClick={toggle}>{done ? 'Build again' : 'Finish now'}</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
