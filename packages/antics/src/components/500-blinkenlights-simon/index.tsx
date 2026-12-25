import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useEnabled, type AnticProps } from '../../core'

export interface BlinkenlightsSimon500Props extends AnticProps {
  /** The error message and the retry or home action. Always shown on the faceplate, under the lights. */
  children?: ReactNode
  /** The service is healthy again: the game ends and every light turns steady green. */
  healthy?: boolean
  /** The four light colours. Default: your usual status colours (ok, warning, error, info). */
  colors?: readonly string[]
  /** Colour of the small activity lights and of every light once healthy. */
  okColor?: string
  /** Faceplate colour. */
  panel?: string
  /** Called with the length of each sequence the player repeats correctly. */
  onLevel?: (level: number) => void
  className?: string
  style?: CSSProperties
}

const COLORS = ['#6ee7a0', '#fbbf24', '#f87171', '#60a5fa']
const SCREW = '#3a4152 0 2px,transparent 2.6px)'

const CSS =
  `.antic-bs{display:inline-flex;flex-direction:column;align-items:center;gap:14px;box-sizing:border-box;max-width:100%;padding:18px 26px;border-radius:12px;background:radial-gradient(circle at 11px 11px,${SCREW},radial-gradient(circle at calc(100% - 11px) 11px,${SCREW},radial-gradient(circle at 11px calc(100% - 11px),${SCREW},radial-gradient(circle at calc(100% - 11px) calc(100% - 11px),${SCREW},var(--p);box-shadow:inset 0 0 0 1px rgba(128,140,160,.3),inset 0 1px 0 1px rgba(255,255,255,.05)}` +
  '.antic-bs-a{display:flex;gap:6px}' +
  '.antic-bs-a i{width:5px;height:5px;border-radius:50%;background:var(--ok);opacity:.22}' +
  '.antic-bs[data-on] .antic-bs-a i{animation:antic-bs-f 1.3s steps(1) infinite}' +
  '.antic-bs[data-ok] .antic-bs-a i{opacity:1}' +
  '.antic-bs-r{display:flex;gap:14px}' +
  '.antic-bs-r button{width:46px;height:46px;padding:0;border:0;border-radius:50%;cursor:pointer;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.3),transparent 45%),color-mix(in srgb,var(--c) 26%,#0b0d12);box-shadow:inset 0 0 0 2px rgba(0,0,0,.45),0 0 0 3px rgba(128,140,160,.2);transition:background .1s,box-shadow .1s;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
  '.antic-bs-r button[data-lit]{background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.75),transparent 50%),var(--c);box-shadow:inset 0 0 0 2px rgba(0,0,0,.15),0 0 0 3px rgba(128,140,160,.2),0 0 22px 2px var(--c)}' +
  '.antic-bs-r button:focus-visible{outline:2px solid #fff;outline-offset:4px}' +
  '.antic-bs-r button:disabled{cursor:default}' +
  '.antic-bs[data-idle] .antic-bs-r button{animation:antic-bs-i 2.4s infinite}' +
  '.antic-bs-s{min-width:25ch;text-align:center;color:#9aa3b5;font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase}' +
  '@keyframes antic-bs-f{0%,100%{opacity:.22}50%{opacity:1}}' +
  '@keyframes antic-bs-i{0%,26%,100%{filter:none}10%{filter:brightness(2.6)}}' +
  '@media(prefers-reduced-motion:reduce){.antic-bs *{animation:none!important;transition:none!important}}'

/**
 * A server-rack faceplate for your 500 page. Its four status lights play a
 * repeat-the-sequence memory game while the user waits; the message and retry
 * action sit on the same faceplate. When `healthy` turns true the game ends
 * and every light goes steady green.
 */
export function BlinkenlightsSimon500({
  children,
  healthy = false,
  colors = COLORS,
  okColor = '#6ee7a0',
  panel = '#0d1017',
  onLevel,
  className,
  style,
  ...schedule
}: BlinkenlightsSimon500Props) {
  const enabled = useEnabled(schedule)
  const s = useRef({ seq: [] as number[], pos: 0, wait: 0, timers: [] as ReturnType<typeof setTimeout>[] }).current
  /** The light that is on, or -1. */
  const [lit, setLit] = useState(-1)
  /** 0 waiting to start, 1 showing the sequence, 2 the player's turn, 3 missed. */
  const [phase, setPhase] = useState(0)
  const [level, setLevel] = useState(0)
  const on = enabled && !healthy

  const later = (fn: () => void, ms: number) => {
    s.timers.push(setTimeout(fn, ms))
  }
  const stop = () => {
    s.timers.forEach(clearTimeout)
    s.timers.length = 0
  }

  /** Add one light to the sequence and play it back, a little faster each round. */
  const show = () => {
    stop()
    s.seq.push((Math.random() * 4) | 0)
    s.pos = 0
    setPhase(1)
    setLit(-1)
    const step = Math.max(280, 560 - s.seq.length * 25)
    s.seq.forEach((k, i) => {
      later(() => setLit(k), 450 + i * step)
      later(() => setLit(-1), 450 + (i + 0.62) * step)
    })
    later(() => setPhase(2), 450 + s.seq.length * step)
  }

  const press = (k: number) => {
    if (!on || phase === 1) return
    if (phase !== 2) {
      // Someone tapping on past a mistake must not skip the answer and lose the score line.
      if (phase === 3 && performance.now() < s.wait) return
      // Any light starts a new game.
      s.seq.length = 0
      setLevel(0)
      show()
      return
    }
    stop()
    setLit(k)
    const want = s.seq[s.pos]
    if (k === want) {
      later(() => setLit(-1), 220)
      if (++s.pos === s.seq.length) {
        setLevel(s.pos)
        onLevel?.(s.pos)
        setPhase(1)
        later(show, 800)
      }
    } else {
      // Show which light it should have been, twice, then wait for a new game.
      setPhase(3)
      s.wait = performance.now() + 1050
      for (let i = 0; i < 2; i++) {
        later(() => setLit(want), 300 + i * 450)
        later(() => setLit(-1), 580 + i * 450)
      }
    }
  }

  // Healthy, switched off or unmounted: the game stops where it is.
  useEffect(() => {
    if (!on) {
      stop()
      s.seq.length = 0
      setLit(-1)
      setPhase(0)
    }
    return stop
  }, [on])

  const keys = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const k = +e.key - 1
    if (k >= 0 && k < 4) press(k)
  }

  const status = healthy
    ? 'All systems go'
    : phase === 1
      ? 'Watch the lights'
      : phase === 2
        ? `Your turn · round ${s.seq.length}`
        : phase === 3
          ? `Missed · you cleared ${level}`
          : 'Press any light to play'

  return (
    <div
      className={className ? `antic-bs ${className}` : 'antic-bs'}
      style={{ '--p': panel, '--ok': okColor, ...style } as CSSProperties}
      data-antic=""
      data-on={on ? '' : undefined}
      data-ok={healthy ? '' : undefined}
      data-idle={on && phase % 3 === 0 && lit < 0 ? '' : undefined}
    >
      <style>{CSS}</style>
      <div className="antic-bs-a" aria-hidden="true">
        {COLORS.concat(COLORS, COLORS).map((_, i) => (
          <i key={i} style={{ animationDuration: `${0.7 + ((i * 7) % 5) * 0.23}s`, animationDelay: `${-((i * 3) % 7) * 0.19}s` }} />
        ))}
      </div>
      <div className="antic-bs-r" role="group" aria-label="Memory game: repeat the sequence of lights" onKeyDown={keys}>
        {COLORS.map((_, k) => (
          <button
            key={k}
            type="button"
            aria-label={`Light ${k + 1}`}
            disabled={healthy}
            data-lit={healthy || lit === k ? '' : undefined}
            style={{ '--c': healthy ? okColor : colors[k % colors.length], animationDelay: `${k * 0.6}s` } as CSSProperties}
            onClick={() => press(k)}
          />
        ))}
      </div>
      <span className="antic-bs-s" aria-live="polite">
        {status}
      </span>
      {children}
    </div>
  )
}
