import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { SkeletonBubbleWrap } from './index'

export default function Demo() {
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(false)

  // A fake fetch: 8 s of skeleton, 3 s of content, then again.
  useEffect(() => {
    setDone(false)
    const finish = setTimeout(() => setDone(true), 8000)
    const again = setTimeout(() => setRun((r) => r + 1), 11000)
    return () => {
      clearTimeout(finish)
      clearTimeout(again)
    }
  }, [run])

  return (
    <DemoStage>
      <DemoCard style={{ width: 420 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: done ? 'var(--accent)' : 'rgba(128,140,165,.34)',
            }}
          />
          <div>
            <div style={{ color: 'var(--fg)', fontWeight: 600 }}>{done ? 'Parcel #4471' : 'Loading order…'}</div>
            <div style={{ fontSize: 13 }}>{done ? 'Out for delivery' : 'Pop the bubble wrap while you wait'}</div>
          </div>
        </div>
        <div style={{ minHeight: 110 }}>
          <SkeletonBubbleWrap done={done} lines={[0.95, 1, 0.9, 0.72, 0.45]}>
            <span style={{ color: 'var(--fg)' }}>
              Your ceramic mugs left the depot at 9:14 and are four stops away. They are packed in two layers of bubble
              wrap, so try to leave some for the unboxing.
            </span>
          </SkeletonBubbleWrap>
        </div>
      </DemoCard>
      <DemoButton onClick={() => setRun((r) => r + 1)}>Restart</DemoButton>
    </DemoStage>
  )
}
