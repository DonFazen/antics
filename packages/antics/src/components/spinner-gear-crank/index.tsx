import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpinnerGearCrankProps extends AnticProps {
  /** The wait is over: show `children` instead. */
  done?: boolean
  children?: ReactNode
  /** Width in px. Default 190. */
  size?: number
  /** Colours of the large, middle and small gear. */
  colors?: readonly string[]
  sparkColor?: string
  /** Idle speed of the large gear, in turns per second. Default 0.12. */
  speed?: number
  /** How long a cranked train keeps running, in seconds. Default 2. */
  coast?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const COLORS = ['#ffb02e', '#4cc2ff', '#ff6b6b']
const PI = Math.PI
const { cos, sin, abs, min, max, hypot, atan2 } = Math
/** Teeth, and the direction from the gear that drives it. The unit is half a tooth's share of the rim. */
const TEETH = [20, 13, 9]
const WAY = [0, -0.62, 0.95]
const X = [0, 0, 0]
const Y = [0, 0, 0]
for (let i = 1; i < 3; i++) {
  const d = (TEETH[i] + TEETH[i - 1]) / 2
  X[i] = X[i - 1] + cos(WAY[i]) * d
  Y[i] = Y[i - 1] + sin(WAY[i]) * d
}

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

function gear(ctx: CanvasRenderingContext2D, n: number, color: string, heat: number, hot: string) {
  const r = n / 2
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    // root, flank, tip, flank
    for (const [a, d] of [[-0.29, -0.62], [-0.15, 0.46], [0.15, 0.46], [0.29, -0.62]]) {
      const t = ((i + a) / n) * TAU
      ctx.lineTo(cos(t) * (r + d), sin(t) * (r + d))
    }
  }
  ctx.closePath()
  const rim = r - 2
  const holes = n > 12 ? 5 : n > 9 ? 4 : 0
  for (let i = 0; i < holes; i++) {
    // windows between the spokes
    const a = (i / holes) * TAU
    const b = a + TAU / holes - 0.36
    const c = a + 0.36
    const lo = r * 0.4
    ctx.moveTo(cos(c) * rim * 0.95, sin(c) * rim * 0.95)
    ctx.arc(0, 0, rim * 0.95, c, b)
    ctx.arc(0, 0, lo, b - 0.1, c + 0.1, true)
    ctx.closePath()
  }
  ctx.fillStyle = color
  ctx.fill('evenodd')
  if (heat > 0) {
    ctx.save()
    ctx.globalAlpha *= heat * 0.55
    ctx.fillStyle = hot
    ctx.fill('evenodd')
    ctx.restore()
  }
  ctx.strokeStyle = 'rgba(0,0,0,.35)'
  ctx.lineWidth = 0.14
  ctx.stroke()
}

/**
 * A spinner of three meshed gears. Drag any gear and the train follows, tooth
 * in tooth; let go and it coasts back to its idle speed.
 */
export function SpinnerGearCrank({
  done = false,
  children,
  size = 190,
  colors = COLORS,
  sparkColor = '#ffe08a',
  speed = 0.12,
  coast = 2,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SpinnerGearCrankProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ angle: 0, v: 0.5, held: -1, grip: 0, sparks: [] as number[][] }).current
  const u = size / (X[2] + TEETH[2] / 2 + TEETH[0] / 2 + 1.4) // px per unit
  const top = min(-TEETH[0] / 2, Y[1] - TEETH[1] / 2) - 0.7
  const low = max(TEETH[0] / 2, Y[2] + TEETH[2] / 2) + 0.7
  const H = (low - top) * u
  const bleed = size * 0.22
  const ox = bleed + (TEETH[0] / 2 + 0.7) * u
  const oy = bleed - top * u

  const draw = ({ ctx, dt, pointer, reduced }: Frame, out: number) => {
    const idle = reduced ? 0 : speed * TAU
    if (s.held >= 0) {
      const i = s.held
      const a = atan2(pointer.y - oy - Y[i] * u, pointer.x - ox - X[i] * u)
      let d = a - s.grip
      d -= Math.round(d / TAU) * TAU
      s.grip = a
      // as an angle of the large gear; neighbours turn the opposite way
      d *= (TEETH[i] / TEETH[0]) * (i % 2 ? -1 : 1)
      s.angle += d
      if (dt) s.v += (clamp(d / dt, -34, 34) - s.v) * 0.35
      if (!pointer.down) s.held = -1
    } else {
      s.v += (idle - s.v) * (1 - Math.exp((-dt * 2) / max(0.1, coast)))
      if (reduced) s.v = 0
      s.angle += s.v * dt
    }
    const heat = clamp((abs(s.v) - 5) / 12, 0, 1)

    ctx.save()
    ctx.translate(ox, oy)
    ctx.scale(u, u)
    ctx.lineJoin = 'round'
    let a = s.angle
    for (let i = 0; i < 3; i++) {
      // a tooth of this gear meets a gap of the one before it
      if (i) a = WAY[i] + PI + PI / TEETH[i] - ((a - WAY[i]) * TEETH[i - 1]) / TEETH[i]
      const r = TEETH[i] / 2
      ctx.save()
      ctx.translate(X[i], Y[i])
      if (done) {
        // the gears spring apart, still spinning
        const k = out * 16
        const w = [-2.5, -1.1, 0.7][i]
        ctx.translate(cos(w) * k, sin(w) * k + out * out * 14)
        ctx.scale(1 - out * 0.8, 1 - out * 0.8)
        ctx.globalAlpha = clamp(1.7 - out * 2.6, 0, 1)
      }
      const face = colors[i % colors.length] || COLORS[i]
      ctx.save()
      ctx.rotate(a + (i % 2 ? -1 : 1) * out * 9)
      gear(ctx, TEETH[i], face, heat, sparkColor)
      ctx.restore()
      /* metal shading stays put while the gear turns under it */
      const g = ctx.createLinearGradient(-r, -r, r, r)
      g.addColorStop(0, 'rgba(255,255,255,.5)')
      g.addColorStop(0.45, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(0,0,30,.42)')
      ctx.strokeStyle = g
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(0, 0, r - 1.35, 0, TAU)
      ctx.stroke()
      const hub = r * 0.3
      ctx.fillStyle = face
      ctx.beginPath()
      ctx.arc(0, 0, hub + 0.35, 0, TAU)
      ctx.fill()
      ctx.fillStyle = g
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, hub * 0.62, 0, TAU)
      ctx.fillStyle = '#e9edf5'
      ctx.fill()
      ctx.fillStyle = g
      ctx.fill()
      ctx.save()
      ctx.rotate(a)
      ctx.strokeStyle = 'rgba(20,26,45,.6)'
      ctx.lineWidth = hub * 0.17
      ctx.beginPath()
      ctx.moveTo(-hub * 0.36, 0)
      ctx.lineTo(hub * 0.36, 0)
      ctx.stroke()
      ctx.restore()
      ctx.restore()
    }

    /* sparks fly from the two places where teeth meet */
    if (heat > 0 && !done && !reduced && s.sparks.length < 56) {
      for (let i = 1; i < 3; i++) {
        if (Math.random() > heat * 1.4) continue
        const r = TEETH[i - 1] / 2
        const dir = (i % 2 ? 1 : -1) * Math.sign(s.v)
        const t = WAY[i] + dir * (PI / 2 + rand(-0.6, 0.6))
        const v = rand(14, 34) * (0.6 + heat)
        s.sparks.push([X[i - 1] + cos(WAY[i]) * r, Y[i - 1] + sin(WAY[i]) * r, cos(t) * v, sin(t) * v, 1])
      }
    }
    ctx.strokeStyle = sparkColor
    ctx.lineCap = 'round'
    s.sparks = s.sparks.filter((p) => {
      p[3] += 60 * dt
      p[0] += p[2] * dt
      p[1] += p[3] * dt
      p[4] -= dt * 1.9
      if (p[4] <= 0) return false
      ctx.globalAlpha = p[4]
      ctx.lineWidth = 0.32 * p[4] + 0.08
      ctx.beginPath()
      ctx.moveTo(p[0], p[1])
      ctx.lineTo(p[0] - p[2] * 0.045, p[1] - p[3] * 0.045)
      ctx.stroke()
      return true
    })
    ctx.restore()
    return !reduced
  }

  const press = (x: number, y: number) => {
    for (let i = 0; i < 3; i++) {
      const dx = x - ox - X[i] * u
      const dy = y - oy - Y[i] * u
      if (hypot(dx, dy) > (TEETH[i] / 2 + 0.8) * u) continue
      s.held = i
      s.grip = atan2(dy, dx)
      return true
    }
    return false
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={(dir) => (s.v = clamp(s.v + (dir || 1) * 9, -30, 30))}
      done={done}
      tail={0.65}
      play={enabled}
      w={size}
      h={H}
      bleed={[bleed, bleed, bleed, bleed]}
      label={label}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
