import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpinnerOrbitSlingProps extends AnticProps {
  /** The wait is over: show `children` instead. */
  done?: boolean
  children?: ReactNode
  /** Width and height in px. Default 170. */
  size?: number
  /** One planet per colour, up to 7. */
  colors?: readonly string[]
  sunColor?: string
  /** How fast everything moves. Default 1. */
  speed?: number
  /** Length of the tails. Default 1. */
  trail?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Planet {
  x: number
  y: number
  vx: number
  vy: number
  /** 1 just after a sling, fading to 0 as it is drawn back to its own ring. */
  wild: number
  /** Where it has been, newest last: x0, y0, x1, y1… */
  past: number[]
}

const COLORS = ['#5ec8ff', '#ff8a5c', '#b18cff', '#5fe0a8']
const { hypot, sqrt, min, max, cos, sin } = Math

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

/** A shaded ball lit from the upper left. */
function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r)
  g.addColorStop(0, 'rgba(255,255,255,.75)')
  g.addColorStop(0.35, 'rgba(255,255,255,.08)')
  g.addColorStop(1, 'rgba(8,10,40,.5)')
  ctx.fillStyle = g
  ctx.fill()
}

/**
 * A spinner that is a tiny solar system. Pull a planet out on its elastic and
 * let go: gravity swings it through a long ellipse and back to its own ring.
 */
export function SpinnerOrbitSling({
  done = false,
  children,
  size = 170,
  colors = COLORS,
  sunColor = '#ffc53d',
  speed = 1,
  trail = 1,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SpinnerOrbitSlingProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ planets: [] as Planet[], sparks: [] as number[][], held: -1, glow: 0 }).current
  const n = clamp(colors.length, 1, 7)
  const bleed = size * 0.4
  const mid = size / 2 + bleed
  const far = mid - size * 0.09 // nothing ever flies further out than this
  const sun = size * 0.115
  const ring = (i: number) => size * (0.19 + (0.3 * (i + 1)) / n)
  const body = (i: number) => size * (0.046 + 0.017 * ((i * 2) % 3))
  const pace = (i: number) => (4.6 - (2.2 * i) / n) * speed

  /** Let planet i go from where it is, never fast enough to leave the canvas. */
  const sling = (i: number, vx: number, vy: number) => {
    const p = s.planets[i]
    const w = pace(i) || 1
    const d = hypot(p.x, p.y)
    // the elastic throws it at the sun, a little to one side so that it swings round
    vx = clamp(vx * 0.25, -400, 400) - (p.x + p.y * 0.45) * w * 0.8
    vy = clamp(vy * 0.25, -400, 400) - (p.y - p.x * 0.45) * w * 0.8
    const k = min(1, sqrt(max(0, far * far - d * d)) / (hypot(vx, vy) / w || 1) + 0.25)
    p.vx = vx * k
    p.vy = vy * k
    p.wild = 1
  }

  const draw = ({ ctx, dt, pointer, reduced }: Frame, out: number) => {
    const ps = s.planets
    ps.length = min(ps.length, n)
    while (ps.length < n) {
      const i = ps.length
      const a = i * 2.4 + 0.6
      const r = ring(i)
      ps.push({ x: cos(a) * r, y: sin(a) * r, vx: -sin(a) * r * pace(i), vy: cos(a) * r * pace(i), wild: 0, past: [] })
    }
    if (s.held >= n) s.held = -1
    if (s.held >= 0 && !pointer.down) {
      sling(s.held, pointer.vx, pointer.vy)
      s.held = -1
    }
    const fall = done ? max(0, 1 - out / 0.32) : 1
    ctx.save()
    ctx.translate(mid, mid)

    ctx.strokeStyle = 'rgba(140,155,190,.28)'
    ctx.lineWidth = 1
    for (let i = 0; i < n; i++) {
      ctx.beginPath()
      ctx.arc(0, 0, ring(i) * fall, 0, TAU)
      ctx.stroke()
    }

    /* move */
    ps.forEach((p, i) => {
      const w = pace(i)
      const r0 = ring(i)
      if (s.held === i) {
        const d = hypot(pointer.x - mid, pointer.y - mid) || 1
        const k = min(1, (far * 0.94) / d)
        p.x = (pointer.x - mid) * k
        p.y = (pointer.y - mid) * k
        p.past.length = 0
        return
      }
      if (reduced) {
        const a = i * 2.4 + 0.6
        p.x = cos(a) * r0
        p.y = sin(a) * r0
        return
      }
      p.wild = max(0, p.wild - dt * 0.28)
      const tame = (1 - p.wild) ** 2 * 4
      for (let k = 0; k < 4; k++) {
        const q = dt / 4
        const d = hypot(p.x, p.y) || 1
        const ux = p.x / d
        const uy = p.y / d
        const out = p.vx * ux + p.vy * uy
        const round = p.vy * ux - p.vx * uy
        // gravity, plus a gentle pull back to the planet's own circle
        const ar = -w * w * d + ((r0 - d) * w * 2 - out * 1.6) * tame
        const at = (r0 * w - round) * tame
        p.vx += (ux * ar - uy * at) * q
        p.vy += (uy * ar + ux * at) * q
        p.x += p.vx * q
        p.y += p.vy * q
        if (d > far) {
          p.x *= far / d
          p.y *= far / d
        }
        if (d < sun && p.wild > 0.1 && s.glow < 0.6) {
          s.glow = 1
          for (let j = 0; j < 9; j++) s.sparks.push([p.x, p.y, p.vx * 0.3 + rand(-90, 90), p.vy * 0.3 + rand(-90, 90), 1])
        }
      }
      p.past.push(p.x, p.y)
      const keep = Math.round((9 + p.wild * 24) * trail) * 2
      if (p.past.length > keep) p.past.splice(0, min(4, p.past.length - keep))
    })
    s.glow = max(0, s.glow - dt * 2)
    if (s.sparks.length > 50) s.sparks.splice(0, s.sparks.length - 50)

    /* tails */
    ctx.lineCap = 'round'
    ps.forEach((p, i) => {
      const m = p.past.length / 2
      ctx.strokeStyle = colors[i] || COLORS[0]
      for (let j = 1; j < m; j++) {
        ctx.globalAlpha = (j / m) ** 1.5 * 0.6 * fall
        ctx.lineWidth = (body(i) * 1.7 * j) / m
        ctx.beginPath()
        ctx.moveTo(p.past[j * 2 - 2] * fall, p.past[j * 2 - 1] * fall)
        ctx.lineTo(p.past[j * 2] * fall, p.past[j * 2 + 1] * fall)
        ctx.stroke()
      }
    })
    ctx.globalAlpha = 1

    /* sun */
    const burst = done ? clamp((out - 0.26) / 0.44, 0, 1) : 0
    const sr = sun * (1 + s.glow * 0.25 + (done ? min(out * 1.6, 0.5) : 0))
    ctx.globalAlpha = 1 - burst
    const halo = ctx.createRadialGradient(0, 0, sr * 0.6, 0, 0, sr * (2.3 + s.glow * 1.2))
    halo.addColorStop(0, sunColor)
    halo.addColorStop(1, 'rgba(255,190,60,0)')
    ctx.globalAlpha *= 0.55
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(0, 0, sr * 3.6, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = 1 - burst
    ball(ctx, 0, 0, sr * (1 + burst * 1.5), sunColor)
    ctx.globalAlpha = 1

    /* planets, and the elastic of the one being pulled */
    ps.forEach((p, i) => {
      const r = body(i) * (0.35 + 0.65 * fall)
      const x = p.x * fall
      const y = p.y * fall
      if (burst) return
      if (s.held === i) {
        const d = hypot(x, y) || 1
        const ox = (-y / d) * r
        const oy = (x / d) * r
        ctx.strokeStyle = colors[i] || COLORS[0]
        ctx.lineWidth = max(1.5, 4 - d / 40)
        ctx.beginPath()
        ctx.moveTo(ox, oy)
        ctx.lineTo(x + ox * 0.9, y + oy * 0.9)
        ctx.moveTo(-ox, -oy)
        ctx.lineTo(x - ox * 0.9, y - oy * 0.9)
        ctx.stroke()
      }
      ball(ctx, x, y, r * (s.held === i ? 1.25 : 1), colors[i] || COLORS[0])
      if (i % 3 === 1) {
        ctx.strokeStyle = 'rgba(255,240,215,.85)'
        ctx.lineWidth = r * 0.28
        ctx.beginPath()
        ctx.ellipse(x, y, r * 1.75, r * 0.5, -0.4, -0.3, Math.PI + 0.3)
        ctx.stroke()
      }
    })

    /* sparks, and the ring the sun leaves at the end */
    ctx.fillStyle = sunColor
    s.sparks = s.sparks.filter((f) => {
      f[0] += f[2] * dt
      f[1] += f[3] * dt
      f[4] -= dt * 1.7
      if (f[4] <= 0) return false
      ctx.globalAlpha = f[4]
      ctx.fillRect(f[0] - 1.3, f[1] - 1.3, 2.6, 2.6)
      return true
    })
    if (burst) {
      ctx.strokeStyle = sunColor
      ctx.globalAlpha = 1 - burst
      ctx.lineWidth = size * 0.05 * (1 - burst)
      ctx.beginPath()
      ctx.arc(0, 0, sun + (far - sun) * sqrt(burst), 0, TAU)
      ctx.stroke()
      for (let j = 0; j < 14; j++) {
        const a = j * 0.449
        const d = sun + (far - sun) * sqrt(burst) * (0.6 + (j % 3) * 0.17)
        ctx.fillStyle = colors[j % n] || COLORS[0]
        ctx.beginPath()
        ctx.arc(cos(a) * d, sin(a) * d, size * 0.022 * (1 - burst), 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()
    return !reduced
  }

  const press = (x: number, y: number) => {
    let best = size * 0.16
    s.planets.forEach((p, i) => {
      const d = hypot(x - mid - p.x, y - mid - p.y) - body(i)
      if (d < best) {
        best = d
        s.held = i
      }
    })
    return s.held >= 0
  }
  const poke = (dir: number) => {
    const i = Math.floor(rand(0, n))
    const p = s.planets[i]
    if (!p) return
    const k = (far * 0.9) / (hypot(p.x, p.y) || 1)
    p.x *= k
    p.y *= k
    sling(i, dir * 900, 0)
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.75}
      play={enabled}
      w={size}
      h={size}
      bleed={[bleed, bleed, bleed, bleed]}
      label={label}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
