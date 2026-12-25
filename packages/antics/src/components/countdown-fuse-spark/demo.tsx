import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { CountdownFuseSpark } from './index'

const WAIT = 10000
const SHOW = 3200

export default function Demo() {
  const [target, setTarget] = useState(() => Date.now() + WAIT)
  const [live, setLive] = useState(false)

  // A 10 s countdown; the launch shows for about 3 s, then a new fuse is lit.
  useEffect(() => {
    setLive(false)
    const again = setTimeout(() => setTarget(Date.now() + WAIT), WAIT + SHOW)
    return () => clearTimeout(again)
  }, [target])

  return (
    <DemoStage>
      <DemoCard title="Spring collection" style={{ width: 460 }}>
        <div style={{ marginBottom: 4 }}>{live ? 'The doors are open.' : 'Goes live in a moment. Swipe past the spark.'}</div>
        <div style={{ minHeight: 108, color: 'var(--fg)', fontSize: 20, fontWeight: 600 }}>
          <CountdownFuseSpark target={target} onZero={() => setLive(true)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 30 }}>
              <span>It is live.</span>
              <DemoButton>Shop the drop</DemoButton>
            </div>
          </CountdownFuseSpark>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setTarget(Date.now() + WAIT)}>Restart</DemoButton>
    </DemoStage>
  )
}
