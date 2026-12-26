import { useEffect, useState } from 'react'
import { DemoButton, DemoCard, DemoStage } from '../../demo-kit'
import { AudioWavePluck } from './index'

/** A fake job: uneven progress for about `seconds`, a pause at 100%, then again. */
function useProgress(seconds: number, first = 0.3): [number, () => void] {
  const [run, setRun] = useState(0)
  const [value, setValue] = useState(first)
  useEffect(() => {
    let v = run ? 0 : first
    let rest = 0
    setValue(v)
    const id = setInterval(() => {
      if (v >= 1) return ++rest > 8 ? setRun((r) => r + 1) : undefined
      v = Math.min(1, v + Math.random() / seconds)
      setValue(v)
    }, 500)
    return () => clearInterval(id)
  }, [run, seconds, first])
  return [value, () => setRun((r) => r + 1)]
}

const PEAKS = Array.from({ length: 96 }, (_, i) => 0.16 + 0.8 * Math.abs(Math.sin(i * 0.41) * Math.cos(i * 0.13 + 0.4)) ** 0.8)

/** The finished player: a plain waveform with a play button that moves a playhead. */
function Player() {
  const [at, setAt] = useState(0)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setAt((v) => (v + 1) % 44), 160)
    return () => clearInterval(id)
  }, [on])
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 120 }}>
      <DemoButton onClick={() => setOn(!on)} aria-label={on ? 'Pause' : 'Play'} style={{ width: 44, height: 44, padding: 0, borderRadius: 22 }}>
        {on ? 'II' : '▶'}
      </DemoButton>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 3, height: 90 }}>
        {Array.from({ length: 44 }, (_, i) => (
          <span key={i} style={{ flex: 1, borderRadius: 3, height: `${PEAKS[Math.floor((i / 44) * 96)] * 100}%`, background: i < at ? 'var(--accent)' : 'var(--muted)' }} />
        ))}
      </div>
    </div>
  )
}

export default function Demo() {
  const [value, restart] = useProgress(28, 0.25)
  return (
    <DemoStage>
      <DemoCard title="Interview, take 2" style={{ width: 520 }}>
        <div style={{ minHeight: 160, display: 'grid', alignItems: 'center' }}>
          <AudioWavePluck value={value} peaks={PEAKS}>
            <Player />
          </AudioWavePluck>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{value >= 1 ? 'Ready to play, 3:42' : `Cleaning up the sound, ${Math.round(value * 100)}%`}</span>
          <DemoButton onClick={restart}>Restart</DemoButton>
        </div>
      </DemoCard>
    </DemoStage>
  )
}
