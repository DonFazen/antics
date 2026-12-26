import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpinnerElasticRingProps extends AnticProps {
  /** The wait is over: show `children` instead. */
  done?: boolean
  children?: ReactNode
  /** Diameter in px. Default 130. */
  size?: number
  /** Thickness of the rubber at rest, in px. Default 19. */
  thickness?: number
  /** Colour of the bright end. */
  color?: string
  /** Colour it fades to. */
  tailColor?: string
  /** Turns per second. Default 0.8. */
  speed?: number
  /** How long it wobbles, 0 to 1. Default 0.6. */
  bounce?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const N = 44 // nodes round the ring
const { cos, sin, hypot, max } = Math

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
 * A spinner made of a fat rubber ring: a loop of nodes joined by springs, so it
 * can be stretched, dented and let go, and always wobbles back into a circle.
 */
export function SpinnerElasticRing({
  done = false,
  children,
  size = 130,
  thickness = 19,
  color = '#ff4f8b',
  tailColor = '#7a5cff',
  speed = 0.8,
  bounce = 0.6,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SpinnerElasticRingProps) {
  const enabled = useEnabled(schedule)
  // offsets of every node from its place on the circle, and their velocities
  const s = useRef({
    x: new Float32Array(N),
    y: new Float32Array(N),
    vx: new Float32Array(N),
    vy: new Float32Array(N),
    held: -1,
    gx: 0,
    gy: 0,
    turn: 0,
    px: 0,
    py: 0,
  }).current
  const bleed = max(70, size * 0.7)
  const mid = size / 2 + bleed
  const R = (size - thickness) / 2
  const hx = (i: number) => cos((i / N) * TAU) * R
  const hy = (i: number) => sin((i / N) * TAU) * R

  const draw = ({ ctx, dt, pointer, reduced }: Frame, out: number) => {
    const { x, y, vx, vy } = s
    if (!pointer.down) s.held = -1
    const px = pointer.x - mid
    const py = pointer.y - mid

    /* the held node goes where the pointer is, its neighbours part of the way */
    const pull = (k: number) => {
      if (s.held < 0) return
      const reach = mid - thickness
      const d = max(1, hypot(px + s.gx, py + s.gy) / reach)
      const tx = (px + s.gx) / d - hx(s.held)
      const ty = (py + s.gy) / d - hy(s.held)
      for (let j = -5; j <= 5; j++) {
        const i = (s.held + j + N) % N
        const f = k * (1 - Math.abs(j) / 6) ** 1.5
        x[i] += (tx - x[i]) * f
        y[i] += (ty - y[i]) * f
        if (!j) vx[i] = vy[i] = 0
      }
    }
    if (reduced) {
      x.fill(0)
      y.fill(0)
      pull(1)
    } else {
      s.turn += dt * speed * TAU
      const steps = 8
      const q = dt / steps
      const drag = Math.exp(-q * lerp(16, 3.2, bounce))
      const dx = px - s.px
      const dy = py - s.py
      const brush = s.held < 0 && !done && enabled && pointer.inside && hypot(dx, dy) < 200
      for (let k = 0; k < steps; k++) {
        for (let i = 0; i < N; i++) {
          const a = i ? i - 1 : N - 1
          const b = i < N - 1 ? i + 1 : 0
          // stretched rubber pulls its neighbours along; a weak spring brings each node home
          const home = done ? 900 : 130
          // and moving with them smooths out the small kinks
          vx[i] = (vx[i] + ((x[a] + x[b] - 2 * x[i]) * 5200 - x[i] * home) * q) * drag + (vx[a] + vx[b] - 2 * vx[i]) * 0.16
          vy[i] = (vy[i] + ((y[a] + y[b] - 2 * y[i]) * 5200 - y[i] * home) * q) * drag + (vy[a] + vy[b] - 2 * vy[i]) * 0.16
        }
        for (let i = 0; i < N; i++) {
          x[i] += vx[i] * q
          y[i] += vy[i] * q
        }
        pull(0.5)
        if (brush) {
          // a passing pointer pushes the rubber aside; it is followed in small steps so none is skipped
          const u = (k + 1) / steps
          const cx = s.px + dx * u
          const cy = s.py + dy * u
          const reach = thickness / 2 + 9
          for (let i = 0; i < N; i++) {
            const ex = hx(i) + x[i] - cx
            const ey = hy(i) + y[i] - cy
            const d = hypot(ex, ey) || 1
            if (d < reach) {
              vx[i] += (ex / d) * (reach - d) * 26
              vy[i] += (ey / d) * (reach - d) * 26
            }
          }
        }
      }
    }
    s.px = px
    s.py = py

    /* outline: thinner where the rubber is stretched */
    const grow = done ? 1 + out * 1.3 : 1
    const X = (i: number) => (hx(i) + x[i]) * grow
    const Y = (i: number) => (hy(i) + y[i]) * grow
    const rest = (TAU * R) / N
    const side: number[][] = [[], [], []]
    let mx = 0
    let my = 0
    for (let i = 0; i < N; i++) {
      const a = (i + N - 1) % N
      const b = (i + 1) % N
      const tx = X(b) - X(a)
      const ty = Y(b) - Y(a)
      const d = hypot(tx, ty) || 1
      const half = (thickness / 2) * clamp(((2 * rest) / d) ** 0.6, 0.28, 1.25) * (done ? 1 - out * 1.6 : 1)
      side[0].push(X(i) + (ty / d) * half, Y(i) - (tx / d) * half)
      side[1].push(X(i) - (ty / d) * half, Y(i) + (tx / d) * half)
      // the highlight runs a little outside the middle
      side[2].push(X(i) + (ty / d) * half * 0.4, Y(i) - (tx / d) * half * 0.4)
      mx += X(i) / N
      my += Y(i) / N
    }
    ctx.save()
    ctx.translate(mid, mid)
    ctx.globalAlpha = done ? max(0, 1 - out * 2.2) : 1
    const loop = (p: number[]) => {
      ctx.moveTo((p[2 * N - 2] + p[0]) / 2, (p[2 * N - 1] + p[1]) / 2)
      for (let i = 0; i < N; i++) {
        const j = ((i + 1) % N) * 2
        ctx.quadraticCurveTo(p[i * 2], p[i * 2 + 1], (p[i * 2] + p[j]) / 2, (p[i * 2 + 1] + p[j + 1]) / 2)
      }
      ctx.closePath()
    }
    const paint = ctx.createConicGradient(s.turn, mx, my)
    paint.addColorStop(0, color)
    paint.addColorStop(0.02, tailColor)
    paint.addColorStop(0.55, tailColor)
    paint.addColorStop(1, color)
    ctx.beginPath()
    loop(side[0])
    loop(side[1])
    ctx.fillStyle = paint
    ctx.fill('evenodd')
    // dimmer towards the tail, so the turning is plain to see
    const dim = ctx.createConicGradient(s.turn, mx, my)
    dim.addColorStop(0, 'rgba(12,8,30,0)')
    dim.addColorStop(0.015, 'rgba(12,8,30,.62)')
    dim.addColorStop(0.8, 'rgba(12,8,30,0)')
    ctx.fillStyle = dim
    ctx.fill('evenodd')
    /* gloss, brightest towards the light at the upper left */
    const gloss = ctx.createLinearGradient(mx - R * 0.6, my - R * 0.9, mx + R * 0.6, my + R * 0.9)
    gloss.addColorStop(0, 'rgba(255,255,255,.85)')
    gloss.addColorStop(0.4, 'rgba(255,255,255,.12)')
    gloss.addColorStop(0.75, 'rgba(255,255,255,.04)')
    gloss.addColorStop(1, 'rgba(255,255,255,.35)')
    ctx.strokeStyle = gloss
    ctx.lineWidth = thickness * 0.17
    ctx.beginPath()
    loop(side[2])
    ctx.stroke()
    ctx.restore()
    return !reduced
  }

  const press = (px: number, py: number) => {
    let best = thickness / 2 + 14
    for (let i = 0; i < N; i++) {
      const ex = hx(i) + s.x[i] - px + mid
      const ey = hy(i) + s.y[i] - py + mid
      const d = hypot(ex, ey)
      if (d < best) {
        best = d
        s.held = i
        s.gx = ex
        s.gy = ey
      }
    }
    return s.held >= 0
  }
  const poke = (dir: number) => {
    for (let i = 0; i < N; i++) {
      s.vx[i] += dir * 900 * (0.4 + cos((i / N) * TAU) * dir)
      s.vy[i] -= dir ? 0 : 900 * (0.4 - sin((i / N) * TAU))
    }
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.45}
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
