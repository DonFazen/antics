import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface AudioWavePluckProps extends AnticProps {
  /** Real progress, 0 to 1. At 1 `children` show instead. */
  value: number
  children?: ReactNode
  /** The real waveform, each 0 to 1. */
  peaks?: readonly number[]
  /** How many strings, 12 to 96. Default 44. */
  strings?: number
  /** Height in px. Default 120. */
  height?: number
  /** Colour of the finished bars at the start of the strip. */
  color?: string
  /** Colour at the end of the strip. */
  endColor?: string
  stringColor?: string
  /** Play a soft note per pluck. Default false. */
  sound?: boolean
  /** Loudness, 0 to 1. Default 0.4. */
  volume?: number
  /** Accessible name of the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Str {
  /** Sideways bend, and how high up it was caught (0 to 1). */
  x: number
  v: number
  at: number
  caught: boolean
  /** 0 a string, 1 a finished bar; and the extra length of a bar, which springs. */
  bar: number
  len: number
  dlen: number
}

const PAD = 18
const NOTES = [0, 2, 4, 7, 9]
const { abs, min, max, sin, exp, PI } = Math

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
  value?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/** The box and canvas of the loader. `children` replace it in the very render `done` is set; the ending plays over them. */
function Loader({ draw, press, poke, done, tail, play, w, h, bleed, label, value, className, style, children }: LoaderProps) {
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
    role: 'progressbar',
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': value === undefined ? undefined : Math.round(value * 100),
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

/**
 * A waveform that is still being made: strings to pluck where the audio is not
 * ready, solid bars where it is, and your player when all of it is.
 */
export function AudioWavePluck({
  value,
  children,
  peaks,
  strings = 44,
  height = 120,
  color = '#7c6cff',
  endColor = '#ff6fae',
  stringColor = '#aab4cc',
  sound = false,
  volume = 0.4,
  label = 'Processing audio',
  className,
  style,
  ...schedule
}: AudioWavePluckProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const done = v >= 1
  const n = clamp(Math.round(strings), 12, 96)
  const s = useRef({ list: [] as Str[], px: -1e4, w: 1, audio: null as AudioContext | null }).current
  useEffect(
    () => () => {
      s.audio?.close()
      s.audio = null
    },
    [],
  )

  const note = (i: number, force: number) => {
    if (!sound || !volume || !navigator.userActivation?.hasBeenActive) return
    const a = (s.audio ??= new AudioContext())
    const step = Math.floor((i / n) * 15)
    const hz = 196 * 2 ** (Math.floor(step / 5) + NOTES[step % 5] / 12)
    const osc = a.createOscillator()
    const gain = a.createGain()
    osc.type = 'triangle'
    osc.frequency.value = hz
    gain.gain.setValueAtTime(volume * 0.16 * force, a.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.7)
    osc.connect(gain).connect(a.destination)
    osc.start()
    osc.stop(a.currentTime + 0.72)
  }

  const draw = ({ ctx, w, dt, pointer, reduced }: Frame, out: number) => {
    const { list } = s
    s.w = w
    list.length = min(list.length, n)
    while (list.length < n) list.push({ x: 0, v: 0, at: 0.5, caught: false, bar: (list.length + 1) / n <= v ? 1 : 0, len: 0, dlen: 0 })
    const gap = (w - PAD * 2) / n
    const X = (i: number) => PAD + (i + 0.5) * gap
    const top = PAD
    const mid = top + height / 2
    const near = pointer.inside && pointer.y > top - 10 && pointer.y < top + height + 10 && enabled && !done
    let busy = done
    const hand = clamp((pointer.y - top) / height, 0.12, 0.88)

    list.forEach((o, i) => {
      const x = X(i)
      const solid = (i + 1) / n <= v + 1e-6
      const crossed = near && s.px > -1e3 && (s.px - x) * (pointer.x - x) <= 0 && s.px !== pointer.x
      if (solid) {
        o.caught = false
        if (o.bar < 1) {
          if (!o.bar) o.dlen = 9
          o.bar = reduced ? 1 : min(1, o.bar + dt * 6)
        }
        if (crossed && !reduced) {
          o.dlen += 7
          note(i, 0.7)
        }
      } else {
        o.bar = 0
        // a slow pointer hooks the string and bends it until it slips off; a quick one just plucks it
        if (crossed && !o.caught && !reduced) {
          o.at = hand
          if (abs(pointer.vx) > 500) {
            o.v = clamp(pointer.vx * 1.6, -2600, 2600)
            note(i, min(1, abs(pointer.vx) / 1400))
          } else o.caught = true
        }
        if (o.caught) {
          o.x = pointer.x - x
          o.v = 0
          busy = true
          if (abs(o.x) > max(13, gap * 1.6) || !near) {
            o.caught = false
            o.x = clamp(o.x, -24, 24)
            note(i, 0.9)
          }
        }
      }
      if (reduced) o.x = o.v = o.len = o.dlen = 0
      else if (!o.caught) {
        // quick enough to blur, so it is solved exactly instead of stepped
        const f = 62 + (i / n) * 34
        const c = Math.cos(f * dt)
        const z = sin(f * dt)
        const k = exp(-dt * 3.4)
        const nx = (o.x * c + (o.v / f) * z) * k
        o.v = (o.v * c - o.x * f * z) * k
        o.x = clamp(nx, -26, 26)
        if (abs(o.x) + abs(o.v) / f < 0.12) o.x = o.v = 0
        else busy = true
      }
      for (let k = 0; k < 4; k++) {
        o.dlen += (-240 * o.len - 9 * o.dlen) * (dt / 4)
        o.len += o.dlen * (dt / 4)
      }
      if (abs(o.len) + abs(o.dlen) * 0.05 > 0.01 || (solid && o.bar < 1)) busy = true
    })
    s.px = pointer.inside ? pointer.x : -1e4

    /* rails */
    const fade = done ? max(0, 1 - out * 2.5) : 1
    ctx.lineCap = 'round'
    const paint = ctx.createLinearGradient(PAD, 0, w - PAD, 0)
    paint.addColorStop(0, color)
    paint.addColorStop(1, endColor)
    const from = PAD + v * n * gap
    if (from < w - PAD) {
      for (const y of [top, top + height]) {
        ctx.globalAlpha = 0.5
        ctx.strokeStyle = stringColor
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(from + 2, y)
        ctx.lineTo(w - PAD, y)
        ctx.stroke()
      }
    }
    list.forEach((o, i) => {
      const x = X(i)
      if (o.bar < 1) {
        const swing = Math.hypot(o.x, o.v / (62 + (i / n) * 34))
        const y = top + height * o.at
        ctx.strokeStyle = stringColor
        ctx.lineWidth = clamp(2.4 - i * (1.2 / n), 1, 2.4)
        const line = (d: number) => {
          ctx.beginPath()
          ctx.moveTo(x, top)
          if (o.caught) ctx.lineTo(x + d, y)
          else ctx.quadraticCurveTo(x + d * 2, y, x, top + height)
          ctx.lineTo(x, top + height)
          ctx.stroke()
        }
        if (swing > 0.6 && !o.caught) {
          // the blur of a vibrating string: a lens as wide as its swing
          ctx.globalAlpha = 0.24 * (1 - o.bar)
          ctx.fillStyle = paint
          ctx.beginPath()
          ctx.moveTo(x, top)
          ctx.quadraticCurveTo(x + swing * 2, y, x, top + height)
          ctx.quadraticCurveTo(x - swing * 2, y, x, top)
          ctx.fill()
          ctx.strokeStyle = paint
        }
        ctx.globalAlpha = 1 - o.bar
        line(o.x)
        if (o.caught) {
          ctx.fillStyle = paint
          ctx.beginPath()
          ctx.arc(x + o.x, y, 3.4, 0, PI * 2)
          ctx.fill()
        }
      }
      if (o.bar) {
        const peak = peaks?.length ? clamp(peaks[Math.floor((i / n) * peaks.length)], 0.04, 1) : 0.35 + 0.3 * abs(sin(i * 0.7) * sin(i * 0.23))
        const ripple = done ? sin(clamp(out * 3.2 - (i / n) * 1.1, 0, 1) * PI) * 0.55 : 0
        const half = max(2, (height / 2 - 4) * min(1.12, (peak + ripple) * (1 + o.len)) * (0.4 + 0.6 * o.bar) + (1 - o.bar) * height * 0.3)
        ctx.globalAlpha = fade
        ctx.strokeStyle = paint
        ctx.lineWidth = max(2, gap * 0.56) * o.bar
        ctx.beginPath()
        ctx.moveTo(x, mid - half)
        ctx.lineTo(x, mid + half)
        ctx.stroke()
      }
    })
    ctx.globalAlpha = 1
    return !reduced && busy
  }

  const press = (x: number, y: number) => {
    if (x < PAD || x > s.w - PAD || y < PAD || y > PAD + height) return false
    const i = clamp(Math.floor(((x - PAD) / (s.w - PAD * 2)) * n), 0, n - 1)
    const o = s.list[i]
    if (o) {
      if (o.bar) o.dlen += 9
      else {
        o.at = clamp((y - PAD) / height, 0.12, 0.88)
        o.v += 1500
      }
      note(i, 1)
    }
    return true
  }
  const poke = (dir: number) =>
    s.list.forEach((o, i) => {
      // strum the lot, harder towards the side the key points at
      const k = dir ? (dir > 0 ? i : n - i) / n : 0.7
      o.at = 0.5
      if (o.bar) o.dlen += 9 * k
      else o.v += 1500 * k
      if (i % 4 === 0) note(i, 0.4)
    })

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.75}
      play={enabled}
      w="100%"
      h={height}
      bleed={[PAD, PAD, PAD, PAD]}
      label={label}
      value={v}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
