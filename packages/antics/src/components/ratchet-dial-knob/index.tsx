import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface RatchetDialKnobProps extends AnticProps {
  /** Value, when you control it. */
  value?: number
  /** Starting value, when you do not. Default `min`. */
  defaultValue?: number
  /** The dial clicked round to a new value. */
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Name in a form. */
  name?: string
  'aria-label'?: string
  /** How a value reads to screen readers, such as `"5 minutes"`. */
  valueText?: (value: number) => string
  disabled?: boolean
  /** Colour of the knob. */
  color?: string
  /** Colour of the pointer and the lit marks. */
  accent?: string
  /** Colour of the toothed wheel behind it. */
  gearColor?: string
  /** Colour of the numbers. Default: the text colour around it. */
  inkColor?: string
  /** Diameter in px, numbers included. Default 240. */
  size?: number
  /** How freely it spins after a flick, 0 to 1. Default 0.5. */
  spin?: number
  /** Tick on every notch. Default false. */
  sound?: boolean
  /** Loudness of the tick, 0 to 1. Default 0.5. */
  volume?: number
  className?: string
  style?: CSSProperties
}

const SWEEP = 270 // degrees from min to max
const RAD = Math.PI / 180

/** A frame loop that sleeps as soon as `step` returns false. */
function useLoop(step: (dt: number) => boolean) {
  const fn = useRef(step)
  fn.current = step
  const raf = useRef(0)
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      raf.current = 0
    },
    [],
  )
  return useCallback(() => {
    if (raf.current) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.033)
      last = now
      raf.current = fn.current(dt) ? requestAnimationFrame(tick) : 0
    }
    raf.current = requestAnimationFrame(tick)
  }, [])
}

/**
 * A rotary knob on a toothed wheel, with a sprung pawl that rides over every
 * tooth. Drag it round and it clicks from notch to notch; flick it and it
 * spins on, ratcheting until it catches. It is a proper slider to the
 * keyboard and to screen readers.
 */
export function RatchetDialKnob({
  value,
  defaultValue,
  onChange,
  min = 0,
  max = 10,
  step = 1,
  name,
  valueText,
  disabled,
  color = '#2f3546',
  accent = '#ff8a3d',
  gearColor = '#c9a25a',
  inkColor = 'currentColor',
  size = 240,
  spin = 0.5,
  sound = false,
  volume = 0.5,
  className,
  style,
  active,
  from,
  to,
  ...aria
}: RatchetDialKnobProps) {
  const enabled = useEnabled({ active, from, to })
  const reduced = useReducedMotion()
  const notches = Math.max(1, Math.round((max - min) / (step || 1)))
  const [own, setOwn] = useState(defaultValue ?? min)
  const now = clamp(value ?? own, min, max)
  const notch = clamp(Math.round((now - min) / (step || 1)), 0, notches)
  const per = SWEEP / notches
  const still = reduced || !enabled

  const host = useRef<HTMLDivElement | null>(null)
  const wheel = useRef<SVGGElement | null>(null)
  const pawl = useRef<SVGGElement | null>(null)
  const audio = useRef<AudioContext | null>(null)
  /** Angles are in notches, so 3 is the fourth mark whatever the range. */
  const s = useRef({ a: notch, v: 0, held: false, free: false, hand: 0, sent: notch, flick: 0, fv: 0 }).current

  const paint = () => {
    wheel.current?.setAttribute('transform', `rotate(${(s.a * per - SWEEP / 2).toFixed(2)})`)
    pawl.current?.setAttribute('transform', `rotate(${(s.flick * 15).toFixed(2)} 27 -103)`)
  }
  const tick = () => {
    s.fv = 14 // the tooth throws the pawl up, its spring slaps it back
    if (!sound) return
    const ctx = (audio.current ??= new AudioContext())
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(2300, t)
    osc.frequency.exponentialRampToValueAtTime(700, t + 0.018)
    env.gain.setValueAtTime(volume * 0.22, t)
    env.gain.exponentialRampToValueAtTime(0.0005, t + 0.03)
    osc.connect(env).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.035)
  }
  const send = (k: number) => {
    if (k === s.sent) return
    s.sent = k
    // keep 0.1 + 0.2 looking like 0.3
    const next = Number((min + k * step).toFixed(6))
    setOwn(next)
    onChange?.(next)
  }

  const loop = (dt: number) => {
    const n = 5
    const q = dt / n
    const before = Math.round(s.a)
    for (let i = 0; i < n; i++) {
      const at = Math.round(s.a)
      if (s.held) {
        // it resists at each notch, then jumps to the next
        const h = clamp(s.hand, -0.25, notches + 0.25)
        const base = Math.round(h)
        const off = h - base
        const aim = base + Math.sign(off) * (Math.abs(off) * 2) ** 3 * 0.32
        const was = s.a
        s.a += (aim - s.a) * (1 - Math.exp(-q * 55))
        s.v = s.v * 0.9 + ((s.a - was) / Math.max(q, 1e-4)) * 0.1
        continue
      }
      const goal = s.free ? clamp(at, 0, notches) : notch
      if (s.free && Math.abs(s.v) > 190 / per && s.a > 0 && s.a < notches) {
        // still quick enough to ride over the teeth
        s.v *= Math.exp(-q * (4.6 - clamp(spin, 0, 1) * 4))
      } else {
        s.free = false
        send(clamp(goal, 0, notches))
        s.v += ((goal - s.a) * 900 - s.v * 34) * q
      }
      s.a += s.v * q
      if (s.a < -0.3 || s.a > notches + 0.3) {
        s.a = clamp(s.a, -0.3, notches + 0.3)
        s.v *= -0.3
      }
    }
    const here = clamp(Math.round(s.a), 0, notches)
    if (here !== clamp(before, 0, notches)) {
      tick()
      if (s.held || s.free) send(here)
    }
    s.fv += (-s.flick * 2600 - s.fv * 42) * dt
    s.flick = Math.max(0, s.flick + s.fv * dt)
    if (!s.flick && s.fv < 0) s.fv = 0
    paint()
    if (s.held || s.free || s.flick > 0.004 || s.fv > 0.1) return true
    if (Math.abs(notch - s.a) > 0.002 || Math.abs(s.v) > 0.02) return true
    s.a = notch
    s.v = s.flick = s.fv = 0
    paint()
    return false
  }
  const wake = useLoop(loop)

  useEffect(() => {
    if (!s.held && !s.free) s.sent = notch
    if (still && !s.held) {
      s.a = notch
      s.v = s.flick = s.fv = 0
      s.free = false
      paint()
    } else wake()
  }, [notch, per, still])
  useEffect(
    () => () => {
      audio.current?.close()
      audio.current = null
    },
    [],
  )

  // the latest closures, so the listeners below can stay put
  const live = useRef({ send, wake, paint, notch, notches, per, still })
  live.current = { send, wake, paint, notch, notches, per, still }
  useEffect(() => {
    const el = host.current
    if (!el || disabled) return
    let last = 0
    let owed = 0
    const angle = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) / RAD
    }
    const down = (e: PointerEvent) => {
      if (e.button) return
      const r = el.getBoundingClientRect()
      if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width * 0.44) return
      s.held = true
      s.free = false
      s.hand = s.a
      last = angle(e)
      el.style.cursor = 'grabbing'
      live.current.wake()
    }
    const move = (e: PointerEvent) => {
      if (!s.held) return
      const a = angle(e)
      const d = ((a - last + 540) % 360) - 180
      last = a
      const { per, notches, still, send, paint } = live.current
      s.hand = clamp(s.hand + d / per, -0.6, notches + 0.6)
      if (still) {
        s.a = clamp(Math.round(s.hand), 0, notches)
        send(s.a)
        paint()
      } else live.current.wake()
    }
    const up = () => {
      if (!s.held) return
      s.held = false
      el.style.cursor = ''
      const { per, still, wake } = live.current
      s.v = clamp(s.v, -1500 / per, 1500 / per)
      s.free = !still
      if (!still) wake()
    }
    // the wheel turns it only while it has the focus, so it never steals a scroll
    const wheelTurn = (e: WheelEvent) => {
      if (document.activeElement !== el) return
      e.preventDefault()
      owed += e.deltaY / (e.deltaMode ? 1 : 45)
      const k = Math.trunc(owed)
      if (!k) return
      owed -= k
      s.free = false
      live.current.send(clamp(live.current.notch - k, 0, live.current.notches))
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('wheel', wheelTurn, { passive: false })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('wheel', wheelTurn)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.held = false
      el.style.cursor = ''
    }
  }, [disabled])

  const mix = (c: string, other: string, part: number) => `color-mix(in srgb,${c},${other} ${part}%)`
  const polar = (deg: number, r: number) => [Math.sin(deg * RAD) * r, -Math.cos(deg * RAD) * r]
  // one tooth per notch where that looks right, otherwise as close as fits
  const teeth = clamp(Math.round(360 / per), 20, 60)
  let gear = ''
  for (let i = 0; i < teeth; i++) {
    const a = (i * 360) / teeth
    const w = 360 / teeth
    const [x, y] = polar(a, 87)
    const [X, Y] = polar(a + w * 0.72, 97)
    gear += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}L${X.toFixed(2)} ${Y.toFixed(2)}`
  }
  let grip = ''
  for (let i = 0; i < 24; i++) {
    const [x, y] = polar(i * 15, 66)
    const [X, Y] = polar(i * 15, 73)
    grip += `M${x.toFixed(1)} ${y.toFixed(1)}L${X.toFixed(1)} ${Y.toFixed(1)}`
  }
  const every = Math.ceil(notches / 60)
  const label = Math.ceil(notches / 12)

  return (
    <div
      ref={host}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={aria['aria-label']}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={now}
      aria-valuetext={valueText?.(now)}
      aria-disabled={disabled}
      className={className}
      data-antic=""
      onKeyDown={(e) => {
        const big = Math.max(1, Math.round(notches / 10))
        const to = { ArrowRight: notch + 1, ArrowUp: notch + 1, ArrowLeft: notch - 1, ArrowDown: notch - 1, PageUp: notch + big, PageDown: notch - big, Home: 0, End: notches }[e.key]
        if (to === undefined || disabled) return
        e.preventDefault()
        s.free = false
        send(clamp(to, 0, notches))
      }}
      style={{ position: 'relative', width: size, maxWidth: '100%', aspectRatio: '1', borderRadius: '50%', cursor: disabled ? 'default' : 'grab', opacity: disabled ? 0.5 : 1, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', ...style }}
    >
      {name && <input type="hidden" name={name} value={now} />}
      <svg aria-hidden="true" viewBox="-140 -140 280 280" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible', color: inkColor }}>
        {Array.from({ length: notches + 1 }, (_, i) => {
          if (i % every && i !== notches) return null
          const a = i * per - SWEEP / 2
          const [x, y] = polar(a, 107)
          const [X, Y] = polar(a, i % label ? 112 : 116)
          const [tx, ty] = polar(a, 128)
          return (
            <g key={i}>
              <path d={`M${x} ${y}L${X} ${Y}`} stroke={i <= notch ? accent : 'currentColor'} opacity={i <= notch ? 1 : 0.4} strokeWidth="3.4" strokeLinecap="round" />
              {i % label === 0 && (
                <text x={tx} y={ty} fill="currentColor" opacity={i === notch ? 1 : 0.6} fontSize="13" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle" dominantBaseline="central">
                  {Number((min + i * step).toFixed(4))}
                </text>
              )}
            </g>
          )
        })}
        <circle r="98" cy="7" fill="#000" opacity=".35" />
        {/* everything that turns */}
        <g ref={wheel} transform={`rotate(${notch * per - SWEEP / 2})`}>
          <path d={`${gear}Z`} fill={gearColor} stroke={mix(gearColor, '#000', 50)} strokeWidth="1.2" strokeLinejoin="round" />
          <circle r="82" fill="none" stroke={mix(gearColor, '#000', 28)} strokeWidth="2" />
          <circle r="77" fill={mix(color, '#000', 45)} />
          <circle r="74" fill={color} />
          <path d={grip} stroke={mix(color, '#000', 55)} strokeWidth="5" strokeLinecap="round" />
          <circle r="60" fill={mix(color, '#000', 28)} />
          <path d="M0 -85V-62" stroke="#0006" strokeWidth="13" strokeLinecap="round" />
          <path d="M0 -85V-62" stroke={accent} strokeWidth="9" strokeLinecap="round" />
        </g>
        {/* the light stays still while the knob turns under it */}
        <circle r="58" fill={color} />
        <path d="M-50 -30A58 58 0 0 1 50 -30A70 70 0 0 0 -50 -30Z" fill="#fff" opacity=".28" />
        <path d="M-68 -30A74 74 0 0 1 -20 -71" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".35" />
        <text y="2" fill="#fff" fontSize="40" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle" dominantBaseline="central">
          {now}
        </text>
        {/* the pawl: a sprung finger that rides over the teeth */}
        <g ref={pawl}>
          <path d="M31 -108L4 -101Q-4 -98 -4 -91L2 -92L30 -97Z" fill="#dfe5f0" stroke="#5b6478" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="27" cy="-103" r="6.5" fill="#8b95a9" stroke="#5b6478" strokeWidth="1.4" />
          <circle cx="25.5" cy="-104.5" r="2" fill="#fff" />
        </g>
      </svg>
    </div>
  )
}
