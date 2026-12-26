import { useEffect, useState } from 'react'
import { DemoButton, DemoPrompt, DemoStage } from '../../demo-kit'
import { ThinkingClayOrb } from './index'

const ANSWER =
  'Start with the north trail while it is cool. It climbs gently for two miles, then opens onto the lake, which is the best place to stop for lunch.'

export default function Demo() {
  const [shown, setShown] = useState(0)

  // A fake model: thinks for a while, then streams an answer a few letters at a time.
  useEffect(() => {
    if (shown >= ANSWER.length + 90) return setShown(0)
    const id = setTimeout(() => setShown((n) => n + 2), shown ? 45 : 16000)
    return () => clearTimeout(id)
  }, [shown])

  const done = shown > 0
  return (
    <DemoStage style={{ gap: 12 }}>
      <div
        style={{
          width: 460,
          maxWidth: '100%',
          minHeight: 230,
          boxSizing: 'border-box',
          display: 'grid',
          alignItems: 'center',
          justifyItems: done ? 'start' : 'center',
          fontSize: 15,
          lineHeight: 1.6,
          color: 'var(--fg)',
        }}
      >
        <ThinkingClayOrb done={done}>{ANSWER.slice(0, shown)}</ThinkingClayOrb>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 460, maxWidth: '100%' }}>
        <DemoPrompt placeholder="Plan a day hike" style={{ flex: 1, width: 'auto', minWidth: 0 }} />
        <DemoButton onClick={() => setShown(done ? 0 : 1)}>{done ? 'Ask again' : 'Answer now'}</DemoButton>
      </div>
    </DemoStage>
  )
}
