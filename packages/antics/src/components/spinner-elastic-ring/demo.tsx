import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SpinnerElasticRing } from './index'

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
          <SpinnerElasticRing done={done} label="Checking stock">
            <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--fg)' }}>12 in stock</div>
            <div style={{ marginTop: 6 }}>Ready to collect today at Mill Street</div>
          </SpinnerElasticRing>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{done ? 'Stock checked' : 'Checking stock'}</span>
          <DemoButton onClick={toggle}>{done ? 'Check again' : 'Finish now'}</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
