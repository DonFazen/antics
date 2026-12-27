import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export type DrumVoice = 'kick' | 'snare' | 'hat' | 'clap' | 'tom' | 'rim' | 'cowbell' | 'crash'

export interface DrumPad {
  label: string
  voice: DrumVoice
  onClick?: (e: MouseEvent) => void
}

export interface DrumPadButtonsProps extends AnticProps {
  /** The buttons. Each one is a pad with its own drum and its own click handler. */
  pads?: DrumPad[]
  /** Light under each pad, repeated if there are more pads. */
  colors?: string[]
  /** Colour of the box. */
  bodyColor?: string
  /** Pads in a row. Default 4. */
  columns?: number
  /** Speed of the backing beat, in beats a minute. Default 104. */
  bpm?: number
  /** Loudness, 0 to 1. Default 0.5. */
  volume?: number
  /** Show the Beat button, which starts a groove to play along to. Default true. */
  beat?: boolean
  /** A pad was hit, by hand or by the beat. */
  onHit?: (index: number, byHand: boolean) => void
  className?: string
  style?: CSSProperties
}

const PADS: DrumPad[] = [
  { label: 'Kick', voice: 'kick' },
  { label: 'Snare', voice: 'snare' },
  { label: 'Hat', voice: 'hat' },
  { label: 'Clap', voice: 'clap' },
  { label: 'Tom', voice: 'tom' },
  { label: 'Rim', voice: 'rim' },
  { label: 'Cowbell', voice: 'cowbell' },
  { label: 'Crash', voice: 'crash' },
]
/** The groove, one letter per sixteenth. */
const GROOVE: [DrumVoice, string][] = [
  ['kick', 'x.....x.x.x.....'],
  ['snare', '....x.......x..x'],
  ['hat', 'x.x.x.x.x.x.x.x.'],
]

/** Every drum is a pitched thump, a burst of noise, or both. */
function sound(ac: AudioContext, noise: AudioBuffer, voice: DrumVoice, loud: number) {
  const now = ac.currentTime
  const thump = (type: OscillatorType, from: number, to: number, len: number, level: number) => {
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, now)
    osc.frequency.exponentialRampToValueAtTime(to, now + len * 0.6)
    gain.gain.setValueAtTime(level * loud, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + len)
    osc.connect(gain).connect(ac.destination)
    osc.start(now)
    osc.stop(now + len)
  }
  const hiss = (type: BiquadFilterType, freq: number, len: number, level: number, at = 0) => {
    const src = ac.createBufferSource()
    const filter = ac.createBiquadFilter()
    const gain = ac.createGain()
    src.buffer = noise
    filter.type = type
    filter.frequency.value = freq
    gain.gain.setValueAtTime(level * loud, now + at)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + len)
    src.connect(filter).connect(gain).connect(ac.destination)
    src.start(now + at)
    src.stop(now + at + len)
  }
  if (voice === 'kick') thump('sine', 160, 42, 0.4, 1)
  else if (voice === 'snare') {
    thump('triangle', 230, 150, 0.14, 0.5)
    hiss('highpass', 1400, 0.2, 0.55)
  } else if (voice === 'hat') hiss('highpass', 8000, 0.06, 0.4)
  else if (voice === 'clap') for (const at of [0, 0.012, 0.026]) hiss('bandpass', 1500, at ? 0.16 : 0.03, 0.8, at)
  else if (voice === 'tom') thump('sine', 210, 88, 0.36, 0.8)
  else if (voice === 'rim') thump('square', 1700, 850, 0.035, 0.3)
  else if (voice === 'cowbell') {
    thump('square', 562, 560, 0.28, 0.16)
    thump('square', 845, 843, 0.28, 0.16)
  } else {
    hiss('highpass', 5200, 1.1, 0.4)
    hiss('bandpass', 9000, 0.5, 0.3)
  }
}

/**
 * A group of buttons that is a drum machine. Every pad has its own drum and a
 * light that bursts from where you hit it. Start the beat and whatever you tap
 * joins in, on time, and keeps coming round. Click handlers are untouched.
 */
export function DrumPadButtons({
  pads = PADS,
  colors = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#3ddc97', '#2ec4ff', '#7c8cff', '#d16bff', '#ffffff'],
  bodyColor = '#262a35',
  columns = 4,
  bpm = 104,
  volume = 0.5,
  beat = true,
  onHit,
  className,
  style,
  ...schedule
}: DrumPadButtonsProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const grid = useRef<HTMLDivElement | null>(null)
  const lights = useRef<HTMLDivElement | null>(null)
  const audio = useRef<{ ac: AudioContext; noise: AudioBuffer } | null>(null)
  const [rolling, setRolling] = useState(false)
  const s = useRef({ start: 0, step: -1, taps: new Set<string>(), skip: '' }).current

  useEffect(
    () => () => {
      audio.current?.ac.close()
      audio.current = null
    },
    [],
  )
  /** Browsers only allow sound after a press, so it starts here. */
  const unlock = () => {
    if (!audio.current) {
      const ac = new AudioContext()
      const noise = ac.createBuffer(1, ac.sampleRate * 1.2, ac.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      audio.current = { ac, noise }
    }
    audio.current.ac.resume()
  }

  /** `x`, `y` in percent of the pad. */
  const hit = (i: number, byHand: boolean, x = 50, y = 50, hard = 1) => {
    const pad = grid.current?.children[i] as HTMLElement | undefined
    if (!pad || !enabled) return
    if (audio.current) sound(audio.current.ac, audio.current.noise, pads[i].voice, volume * hard)
    onHit?.(i, byHand)
    const [flash, ring] = [...pad.querySelectorAll<HTMLElement>('i')]
    flash.animate([{ opacity: byHand ? 1 : 0.7 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' })
    if (reduced) return
    ring.style.left = `${x}%`
    ring.style.top = `${y}%`
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 480, easing: 'ease-out' })
    pad.animate(
      [{ transform: `perspective(300px) translateZ(${-22 * hard}px) rotateX(${(50 - y) * 0.16}deg) rotateY(${(x - 50) * 0.16}deg)` }, { transform: 'perspective(300px) translateZ(6px)', offset: 0.6 }, { transform: 'none' }],
      { duration: 210, easing: 'ease-out' },
    )
  }

  /** A tap by hand also joins the loop, moved to the nearest sixteenth. */
  const tap = (i: number, x?: number, y?: number, hard?: number) => {
    unlock()
    hit(i, true, x, y, hard)
    if (!rolling) return
    const len = 15000 / bpm
    const exact = (performance.now() - s.start) / len
    const step = Math.round(exact)
    const id = `${step % 16}:${i}`
    if (s.taps.size < 64) s.taps.add(id)
    s.skip = step > exact ? id : '' // it has just been heard
  }

  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!rolling || !enabled) return
    s.start = performance.now()
    s.step = -1
    const len = 15000 / bpm
    const clock = window.setInterval(() => {
      const step = Math.floor((performance.now() - s.start) / len)
      if (step === s.step) return
      s.step = step
      const k = step % 16
      ;[...(lights.current?.children ?? [])].forEach((l, i) => ((l as HTMLElement).style.opacity = i === k ? '1' : '.22'))
      pads.forEach((p, i) => {
        const id = `${k}:${i}`
        const mine = s.taps.has(id) && s.skip !== id
        if (mine || GROOVE.some(([v, row]) => v === p.voice && row[k] === 'x')) latest.current(i, false, 50, 50, 0.75)
      })
      s.skip = ''
    }, 12)
    const hide = () => document.hidden && setRolling(false)
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearInterval(clock)
      document.removeEventListener('visibilitychange', hide)
      s.taps.clear()
      for (const l of lights.current?.children ?? []) (l as HTMLElement).style.opacity = '.22'
    }
  }, [rolling, bpm, enabled])

  const down = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (e.button || !enabled) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100
    const y = ((e.clientY - r.top) / r.height) * 100
    // the middle is louder than the edge
    tap(i, x, y, clamp(1.15 - Math.hypot(x - 50, y - 50) / 130, 0.6, 1.1))
  }
  const key = (e: KeyboardEvent) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const n = Number(e.key) - 1
    if (n >= 0 && n < pads.length) tap(n)
  }

  return (
    <div
      role="group"
      aria-label="Drum pads"
      className={className}
      data-antic=""
      onKeyDown={key}
      style={{ padding: 16, borderRadius: 18, background: `linear-gradient(165deg,#ffffff24,#fff0 35%,#0000 70%,#0005),${bodyColor}`, boxShadow: '0 18px 34px #0008,inset 0 0 0 1px #ffffff1f,inset 0 -4px 0 #0004', ...style }}
    >
      {beat && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <button
            type="button"
            aria-pressed={rolling}
            disabled={!enabled}
            onClick={() => {
              unlock()
              setRolling(!rolling)
            }}
            style={{
              font: '700 13px/1 system-ui,sans-serif',
              padding: '10px 16px',
              border: 0,
              borderRadius: 8,
              cursor: 'pointer',
              color: rolling ? '#20140a' : '#f1f3f8',
              background: `linear-gradient(#ffffff3d,#fff0 55%),${rolling ? colors[1] ?? '#ff9f1c' : '#454b5b'}`,
              boxShadow: rolling ? `0 0 16px ${colors[1] ?? '#ff9f1c'}` : '0 3px 0 #0006',
            }}
          >
            {rolling ? 'Stop' : 'Beat'}
          </button>
          <div ref={lights} aria-hidden="true" style={{ flex: 1, display: 'flex', gap: 5, padding: '9px 10px', borderRadius: 8, background: '#0c0e13', boxShadow: 'inset 0 2px 5px #000' }}>
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} style={{ flex: 1, height: 8, borderRadius: 2, opacity: 0.22, background: i % 4 ? '#8fe3ff' : colors[0] ?? '#ff4d6d' }} />
            ))}
          </div>
        </div>
      )}
      <div ref={grid} style={{ display: 'grid', gridTemplateColumns: `repeat(${columns},1fr)`, gap: 10 }}>
        {pads.map((p, i) => {
          const c = colors[i % colors.length] ?? '#fff'
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                // Enter and Space arrive here without a pointer
                if (!e.detail && enabled) tap(i)
                p.onClick?.(e)
              }}
              onPointerDown={(e) => down(e, i)}
              style={{
                position: 'relative',
                overflow: 'hidden',
                height: 84,
                padding: '0 0 10px 11px',
                display: 'flex',
                alignItems: 'flex-end',
                border: 0,
                borderRadius: 11,
                cursor: 'pointer',
                color: '#eef1f7',
                font: '700 13px/1 system-ui,sans-serif',
                background: `radial-gradient(circle at 40% 22%,#ffffff4d,#fff0 55%,#0004),color-mix(in srgb,${c} 46%,#2b303c)`,
                boxShadow: `0 0 0 2px color-mix(in srgb,${c} 75%,#14171e),0 6px 10px #0008,0 0 16px color-mix(in srgb,${c} 38%,transparent),inset 0 1px 0 #fff4`,
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
                userSelect: 'none',
              }}
            >
              <i style={{ position: 'absolute', inset: 0, opacity: 0, background: `radial-gradient(circle,#fff,${c} 45%)` }} />
              <i style={{ position: 'absolute', width: 230, height: 230, borderRadius: '50%', opacity: 0, background: `radial-gradient(closest-side,#fff0 45%,#fff 62%,${c} 78%,#fff0)` }} />
              <span style={{ position: 'relative', textShadow: '0 1px 3px #000a' }}>{p.label}</span>
              {i < 9 && <span aria-hidden="true" style={{ position: 'absolute', top: 9, right: 10, fontSize: 11, opacity: 0.5 }}>{i + 1}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
