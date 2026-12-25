import { useState } from 'react'
import { DemoButton, DemoNav, DemoStage } from '../../demo-kit'
import { NavbarPetCreature, type NavbarPetCreatureProps } from './index'

type Mood = NonNullable<NavbarPetCreatureProps['mood']>
const MOODS: Mood[] = ['calm', 'happy', 'sleepy', 'worried']

export default function Demo() {
  const [mood, setMood] = useState<Mood>('calm')
  const [wins, setWins] = useState(0)
  return (
    <DemoStage style={{ gap: 22, paddingTop: 72 }}>
      <NavbarPetCreature mood={mood} cheer={wins} style={{ width: 460, maxWidth: '100%' }}>
        <DemoNav style={{ width: '100%' }} />
      </NavbarPetCreature>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        {MOODS.map((m) => (
          <DemoButton
            key={m}
            aria-pressed={m === mood}
            onClick={() => setMood(m)}
            style={
              m === mood
                ? { padding: '6px 12px', textTransform: 'capitalize', border: '1px solid transparent' }
                : { padding: '6px 12px', textTransform: 'capitalize', background: 'var(--panel-2)', color: 'var(--fg)', border: '1px solid var(--border)' }
            }
          >
            {m}
          </DemoButton>
        ))}
        <DemoButton
          onClick={() => setWins((n) => n + 1)}
          style={{ padding: '6px 12px', background: 'transparent', color: 'var(--fg)', borderColor: 'var(--accent)' }}
        >
          Task done!
        </DemoButton>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 13 }}>Hover it to pet it. Click it to make it hop.</div>
    </DemoStage>
  )
}
