import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SpinnerOrbitSling } from './index'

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
      <DemoCard style={{ width: 340, textAlign: 'center', overflow: 'visible' }}>
        <div style={{ height: 236, display: 'grid', placeItems: 'center' }}>
          <SpinnerOrbitSling done={done} label="Finding your route">
            <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--fg)' }}>4 h 12 min</div>
            <div style={{ marginTop: 6 }}>Northgate to Harbour Point, one change</div>
          </SpinnerOrbitSling>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Best route found' : 'Finding your route'}</span>
          <DemoButton onClick={toggle}>{done ? 'Search again' : 'Finish now'}</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
