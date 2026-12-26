import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CountdownDialWindupProps extends AnticProps {
  /** The real moment the countdown reaches zero. */
  target: number | Date
  /** When the countdown began. Default: the first render of this target. */
  start?: number | Date
  /** What launches: shown when the time runs out. */
  children?: ReactNode
  /** Called once when zero is reached. */
  onZero?: () => void
  /** Diameter in px. Default 230. */
  size?: number
  /** Colour of the body. */
  color?: string
  faceColor?: string
  /** Colour of the time left on the face. */
  wedgeColor?: string
  /** Print the time left on the knob. Default true. */
  showTime?: boolean
  /** Tick while it is twisted, and ring at zero. Default false. */
  sound?: boolean
  /** Loudness, 0 to 1. Default 0.4. */
  volume?: number
  /** Accessible name of the timer. */
  label?: string
  className?: string
  style?: CSSProperties
}

const FULL = TAU * 0.9 // the knob turns this far for the whole time
const NOTCH = FULL / 60
const { sin, cos, min, max, abs, hypot, floor, round, atan2, PI } = Math

interface LoaderProps {
  draw: (frame: Frame, out: number) => boolean
  /** A press at canvas x, y. Return true if it landed on the toy. */
  press: (x: number, y: number) => boolean
  /** Arrow keys give -1 or 1, Space and Enter 0. */
  poke: (dir: number) => void
  done: boolean
  /** Seconds the canvas plays on over the finished content. */
  tail: number
  play: boolean
  w: number | string
  h: number
  /** Canvas reach past the box: top, right, bottom, left. */
  bleed: [number, number, number, number]
  label: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/** The box and canvas of the loader. `children` replace it in the very render `done` is set; the ending plays over them. */
function Loader({ draw, press, poke, done, tail, play, w, h, bleed, label, className, style, children }: LoaderProps) {
  const [t, r, b, l] = bleed
  const host = useRef<HTMLDivElement | null>(null)
  const [gone, setGone] = useState(done)
  const live = !done || !gone
  const out = useRef(0)
  const { ref, wake } = useAnticCanvas((f) => {
    out.current = done ? out.current + f.dt : 0
    f.ctx.clearRect(0, 0, f.w, f.h)
    if (done && (f.reduced || out.current > tail)) {
      setGone(true)
      return false
    }
    return draw(f, out.current)
  }, live)
  useEffect(() => {
    if (!done) setGone(false)
  }, [done])

  const latest = useRef(press)
  latest.current = press
  const on = play && !done
  useEffect(() => {
    const el = host.current
    if (!el || !on) return
    let mine = false
    const down = (e: PointerEvent) => {
      const box = ref.current!.getBoundingClientRect()
      mine = !e.button && latest.current(e.clientX - box.left, e.clientY - box.top)
      if (mine) wake()
    }
    // only a press on the toy itself keeps the page from scrolling
    const touch = (e: TouchEvent) => mine && e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('touchstart', touch, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('touchstart', touch)
    }
  }, [on])

  const wide = typeof w === 'string'
  const loading = !done && {
    role: 'timer',
    'aria-label': label,
    tabIndex: play ? 0 : undefined,
    onKeyDown: (e: KeyboardEvent) => {
      const dir = { ArrowLeft: -1, ArrowRight: 1, ' ': 0, Enter: 0 }[e.key]
      if (!on || dir === undefined) return
      e.preventDefault()
      poke(dir)
      wake()
    },
  }
  return (
    <div
      ref={host}
      data-antic=""
      className={className}
      {...loading}
      style={{
        position: 'relative',
        display: wide ? 'block' : 'inline-block',
        verticalAlign: 'middle',
        ...(!done && { width: w, height: h, userSelect: 'none', WebkitUserSelect: 'none' }),
        ...style,
      }}
    >
      {done && children}
      {live && (
        <canvas
          ref={ref}
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: `calc(50% - ${h / 2 + t}px)`,
            left: wide ? -l : `calc(50% - ${(w as number) / 2 + l}px)`,
            width: wide ? `calc(100% + ${l + r}px)` : (w as number) + l + r,
            height: h + t + b,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}
    </div>
  )
}


/** 95 -> "1:35", with hours and days only when there are some. */
const clock = (sec: number) => {
  const two = (v: number) => String(floor(v)).padStart(2, '0')
  const d = floor(sec / 86400)
  const h = floor(sec / 3600) % 24
  return d ? `${d}d ${h}h` : h ? `${h}:${two((sec / 60) % 60)}:${two(sec % 60)}` : `${floor(sec / 60)}:${two(sec % 60)}`
}

/**
 * A countdown on a kitchen timer. The dial always comes back to the real time
 * left, however far it has been wound, and rings at zero.
 */
export function CountdownDialWindup({
  target,
  start,
  children,
  onZero,
  size = 230,
  color = '#ff5a4f',
  faceColor = '#fdf6ea',
  wedgeColor = '#ff5a4f',
  showTime = true,
  sound = false,
  volume = 0.4,
  label = 'Time remaining',
  className,
  style,
  ...schedule
}: CountdownDialWindupProps) {
  const enabled = useEnabled(schedule)
  const end = +target
  const [now, setNow] = useState<number | null>(null) // null until mounted, so server and client agree
  const s = useRef({ first: 0, end: 0, a: -1, v: 0, held: false, grip: 0, click: 0, jolt: 0, audio: null as AudioContext | null, rang: false }).current
  if (now !== null && s.end !== end) {
    s.end = end
    s.first = now
    s.rang = false
  }
  const from = start === undefined ? s.first : +start
  const total = max(1000, end - from)
  const left = now === null ? total : max(0, end - now)
  const done = now !== null && left <= 0

  useEffect(() => {
    let id = 0
    const tick = () => {
      const t = Date.now()
      setNow(t)
      // wake on the next whole second left, and exactly at zero
      if (end > t) id = window.setTimeout(tick, min(1000, (end - t) % 1000 || 1000) + 4)
    }
    tick()
    return () => clearTimeout(id)
  }, [end])
  const zero = useRef(onZero)
  zero.current = onZero
  useEffect(() => {
    if (!done || s.rang) return
    s.rang = true
    for (let i = 0; i < 12; i++) blip(i % 2 ? 1900 : 2300, 0.5, i * 0.055)
    zero.current?.()
  }, [done])
  useEffect(
    () => () => {
      s.audio?.close()
      s.audio = null
    },
    [],
  )

  const blip = (hz: number, loud: number, delay = 0) => {
    if (!sound || !volume || !navigator.userActivation?.hasBeenActive) return
    const a = (s.audio ??= new AudioContext())
    const t = a.currentTime + delay
    const osc = a.createOscillator()
    const gain = a.createGain()
    osc.type = 'square'
    osc.frequency.value = hz
    gain.gain.setValueAtTime(volume * 0.12 * loud, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
    osc.connect(gain).connect(a.destination)
    osc.start(t)
    osc.stop(t + 0.06)
  }

  const bleed = 26
  const mid = size / 2 + bleed
  const R = size / 2

  const draw = ({ ctx, dt, pointer, reduced }: Frame, out: number) => {
    const truth = (left / total) * FULL
    if (s.a < 0) s.a = truth
    if (!pointer.down) s.held = false
    let busy = done || s.held
    if (s.held) {
      const a = atan2(pointer.y - mid, pointer.x - mid)
      let d = a - s.grip
      d -= round(d / TAU) * TAU
      s.grip = a
      s.a += d * min(1, hypot(pointer.x - mid, pointer.y - mid) / 22)
      s.v = 0
      // the stops at both ends give a little
      if (s.a < 0) s.a *= 0.3
      if (s.a > FULL) s.a = FULL + (s.a - FULL) * 0.3
    } else if (reduced) s.a = truth
    else {
      // clockwork: it runs back at a steady whirr and lands with a small bounce
      const off = truth - s.a
      for (let k = 0; k < 4; k++) {
        const far = truth - s.a
        s.v += clamp(far * 300 - s.v * 22, -160, 160) * (dt / 4)
        s.v = clamp(s.v, -9, 9)
        s.a += s.v * (dt / 4)
      }
      if (abs(off) > 0.0008 || abs(s.v) > 0.004) busy = true
      else s.a = truth
    }
    const notch = round(s.a / NOTCH)
    if (notch !== s.click) {
      if (s.held || abs(s.v) > 1.2) {
        blip(s.held ? 1100 : 800, 1)
        s.jolt = 1
      }
      s.click = notch
    }
    s.jolt = reduced ? 0 : max(0, s.jolt - dt * 14)
    if (s.jolt) busy = true

    const ring = done ? sin(out * 75) * max(0, 1 - out * 1.3) : 0
    ctx.save()
    ctx.translate(mid + ring * 5, mid - (done ? abs(sin(out * 24)) * 9 * max(0, 1 - out) : 0))
    ctx.rotate(ring * 0.07 + s.jolt * 0.006 * (notch % 2 ? 1 : -1))
    ctx.globalAlpha = done ? clamp((0.95 - out) * 3, 0, 1) : 1
    const disc = (r: number, fill: string | CanvasGradient) => {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, TAU)
      ctx.fillStyle = fill
      ctx.fill()
    }
    const shine = (r: number, up: number, down: number) => {
      const g = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, r)
      g.addColorStop(0, `rgba(255,255,255,${up})`)
      g.addColorStop(0.5, 'rgba(255,255,255,0)')
      g.addColorStop(1, `rgba(20,0,20,${down})`)
      return g
    }

    /* body */
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 16
    ctx.shadowOffsetY = 7
    disc(R, color)
    ctx.shadowColor = 'transparent'
    disc(R, shine(R, 0.55, 0.5))
    disc(R * 0.89, 'rgba(0,0,0,.35)')
    disc(R * 0.87, faceColor)

    /* wedge of time left, up to where the knob points */
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, R * 0.83, -PI / 2, -PI / 2 + clamp(s.a, 0, FULL))
    ctx.closePath()
    ctx.fillStyle = wedgeColor
    ctx.globalAlpha *= 0.85
    ctx.fill()
    ctx.globalAlpha /= 0.85
    ctx.lineCap = 'round'
    for (let i = 0; i <= 60; i++) {
      const a = i * NOTCH - PI / 2
      const long = i % 10 === 0
      ctx.strokeStyle = i * NOTCH < s.a - 0.01 ? 'rgba(255,255,255,.95)' : 'rgba(50,30,50,.75)'
      ctx.lineWidth = R * (long ? 0.024 : 0.011)
      ctx.beginPath()
      ctx.moveTo(cos(a) * R * (long ? 0.71 : 0.755), sin(a) * R * (long ? 0.71 : 0.755))
      ctx.lineTo(cos(a) * R * 0.8, sin(a) * R * 0.8)
      ctx.stroke()
    }
    /* figures, in whatever unit suits the whole time */
    const secs = total / 1000
    const unit = secs > 172800 ? 86400 : secs > 7200 ? 3600 : secs > 120 ? 60 : 1
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 ${R * 0.115}px system-ui,sans-serif`
    for (let i = 0; i <= 6; i++) {
      const a = i * 10 * NOTCH - PI / 2
      const n = (secs / unit) * (i / 6)
      ctx.fillStyle = i * 10 * NOTCH < s.a - 0.05 ? '#fff' : '#3a2436'
      ctx.fillText(String(n < 10 && n % 1 > 0.05 && n % 1 < 0.95 ? n.toFixed(1) : round(n)), cos(a) * R * 0.605, sin(a) * R * 0.605)
    }

    /* knob: a scalloped rim, a pointer and a grip */
    const k = R * 0.44
    ctx.save()
    ctx.rotate(s.a)
    ctx.shadowColor = 'rgba(0,0,0,.5)'
    ctx.shadowBlur = 10
    ctx.shadowOffsetY = 5
    ctx.beginPath()
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * TAU
      const r = k * (1 + 0.035 * cos(a * 20))
      ctx.lineTo(cos(a) * r, sin(a) * r)
    }
    ctx.moveTo(-k * 0.24, -k * 0.9)
    ctx.lineTo(0, -k * 1.32)
    ctx.lineTo(k * 0.24, -k * 0.9)
    ctx.fillStyle = color
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.rotate(-s.a) // the light stays where it is
    ctx.fillStyle = shine(k, 0.5, 0.45)
    ctx.fill()
    disc(k * 0.8, color)
    disc(k * 0.8, shine(k * 0.8, 0.12, 0.38))
    ctx.rotate(s.a)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = k * 0.1
    ctx.beginPath()
    ctx.moveTo(0, -k * 1.12)
    ctx.lineTo(0, -k * 0.86)
    ctx.stroke()
    ctx.restore()
    if (showTime && !done) {
      const text = clock(Math.ceil(left / 1000 - 0.05))
      ctx.fillStyle = '#fff'
      ctx.font = `800 ${k * (text.length > 5 ? 0.33 : 0.48)}px system-ui,sans-serif`
      ctx.fillText(text, 0, k * 0.03)
    }
    /* a glint across the glass */
    ctx.globalAlpha *= 0.2
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = R * 0.05
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.79, PI * 1.08, PI * 1.38)
    ctx.stroke()
    ctx.restore()

    /* ringing */
    if (done) {
      ctx.strokeStyle = color
      ctx.lineCap = 'round'
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.26
        const p = (out * 3 + (i % 2) * 0.5) % 1
        ctx.globalAlpha = (1 - p) * clamp((0.95 - out) * 3, 0, 1)
        ctx.lineWidth = 5 * (1 - p) + 1
        ctx.beginPath()
        ctx.moveTo(mid + cos(a) * (R + 3 + p * 9), mid + sin(a) * (R + 3 + p * 9))
        ctx.lineTo(mid + cos(a) * (R + 9 + p * 14), mid + sin(a) * (R + 9 + p * 14))
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    return !reduced && busy
  }

  const press = (x: number, y: number) => {
    if (hypot(x - mid, y - mid) > R) return false
    s.held = true
    s.grip = atan2(y - mid, x - mid)
    return true
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={(dir) => (s.a = clamp(s.a + (dir || 1) * NOTCH * 12, 0, FULL))}
      done={done}
      tail={0.95}
      play={enabled}
      w={size}
      h={size}
      bleed={[bleed, bleed, bleed, bleed]}
      label={`${label}: ${clock(Math.ceil(left / 1000 - 0.05))}`}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
