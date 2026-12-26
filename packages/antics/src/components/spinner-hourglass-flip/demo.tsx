import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SpinnerHourglassFlip } from './index'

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
  const [done, toggle] = useJob(20)
  return (
    <DemoStage>
      <DemoCard style={{ width: 340, textAlign: 'center' }}>
        <div style={{ height: 246, display: 'grid', placeItems: 'center' }}>
          <SpinnerHourglassFlip done={done} label="Building your quote">
            <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--fg)' }}>$38 a month</div>
            <div style={{ marginTop: 6 }}>Home cover, cancel any time</div>
          </SpinnerHourglassFlip>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Your quote is ready' : 'Building your quote'}</span>
          <DemoButton onClick={toggle}>{done ? 'Start again' : 'Finish now'}</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
