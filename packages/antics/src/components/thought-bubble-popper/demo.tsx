import { useEffect, useState } from 'react'
import { DemoButton, DemoStage } from '../../demo-kit'
import { ThoughtBubblePopper } from './index'

const STEPS = ['Reading your notes', 'Checking the dates', 'Is Friday free?', 'Looking up trains', 'Comparing two hotels', 'Adding up the cost', 'Is breakfast included?', 'Writing it up']

export default function Demo() {
  const [n, setN] = useState(2)
  // A fake model: a new thought every two and a half seconds, then the answer.
  const done = n > STEPS.length + 2
  useEffect(() => {
    const id = setTimeout(() => setN(done ? 1 : n + 1), done ? 8000 : 2500)
    return () => clearTimeout(id)
  }, [n, done])
  return (
    <DemoStage style={{ padding: 12, gap: 10 }}>
      <div style={{ width: 500, maxWidth: '100%', minHeight: 292, color: 'var(--fg)', fontSize: 15, lineHeight: 1.6 }}>
        <ThoughtBubblePopper steps={STEPS.slice(0, n)} done={done}>
          Take the 9:12 train on Friday and stay two nights at the Harbour Inn. With breakfast included, the whole weekend comes to $318, which leaves $82 of
          your budget for dinner by the water.
        </ThoughtBubblePopper>
      </div>
      <DemoButton onClick={() => setN(done ? 1 : STEPS.length + 3)} style={{ padding: '6px 14px' }}>
        {done ? 'Ask again' : 'Answer now'}
      </DemoButton>
    </DemoStage>
  )
}
