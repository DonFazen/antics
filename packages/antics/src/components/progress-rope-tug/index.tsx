import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ProgressRopeTugProps extends AnticProps {
  /** Real progress, 0 to 1. At 1 `children` show instead. */
  value: number
  children?: ReactNode
  /** Thickness of the rope in px. Default 15. */
  thickness?: number
  /** Colour of the finished part, the knot and the flag. */
  color?: string
  /** Colour of the rope still to go. */
  ropeColor?: string
  postColor?: string
  /** Print the percentage on the flag. Default true. */
  showValue?: boolean
  /** How long the rope hums, 0 to 1. Default 0.5. */
  bounce?: number
  /** Accessible name of the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

const N = 41 // points along the rope
const H = 96
const UP = 62 // canvas reach above and below, for long pulls
const POST = 18
const { abs, min, max, hypot, sin, cos, PI, atan2 } = Math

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
 * A progress bar made of rope. The knot sits at the real percentage; it can be
 * hauled about, but always twangs back to where it belongs.
 */
export function ProgressRopeTug({
  value,
  children,
  thickness = 15,
  color = '#ff9f43',
  ropeColor = '#c9b28f',
  postColor = '#7c5a3c',
  showValue = true,
  bounce = 0.5,
  label = 'Loading',
  className,
  style,
  ...schedule
}: ProgressRopeTugProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const done = v >= 1
  const s = useRef({
    // offsets of every point from the resting rope, and their speeds
    x: new Float32Array(N),
    y: new Float32Array(N),
    vx: new Float32Array(N),
    vy: new Float32Array(N),
    at: -1,
    held: -1,
    gx: 0,
    gy: 0,
    flag: 0,
    dflag: 0,
    px: 0,
    py: 0,
    w: 0,
    dust: [] as number[][],
  }).current
  const X = (i: number, w: number) => POST + ((w - POST * 2) * i) / (N - 1)
  const Y = (i: number) => UP + H * 0.4 + sin((i / (N - 1)) * PI) * 9

  const draw = ({ ctx, w, dt, pointer, reduced }: Frame, out: number) => {
    const { x, y, vx, vy } = s
    s.w = w
    s.at = s.at < 0 || reduced ? v : s.at + (v - s.at) * min(1, dt * 8)
    let busy = abs(s.at - v) > 0.0005 || s.held >= 0 || done || s.dust.length > 0
    if (s.held >= 0 && !pointer.down) {
      const far = hypot(x[s.held], y[s.held])
      const n = reduced ? 0 : min(18, far / 5)
      for (let i = 0; i < n; i++) {
        const j = clamp(s.held + Math.round(rand(-6, 6)), 1, N - 2)
        s.dust.push([X(j, w) + x[j], Y(j) + y[j], rand(-60, 60) - x[j], rand(-60, 60) - y[j] * 0.8, rand(1, 2.6), 1])
      }
      s.held = -1
    }

    /* pull: the held point follows the pointer, the rope either side runs straight to it */
    const pull = () => {
      const h = s.held
      if (h < 0) return
      x[h] = clamp(pointer.x + s.gx, 8, w - 8) - X(h, w)
      y[h] = clamp(pointer.y + s.gy, 12, UP * 2 + H - 12) - Y(h)
      vx[h] = vy[h] = 0
    }
    if (reduced) {
      x.fill(0)
      y.fill(0)
      const h = s.held
      if (h >= 0) {
        pull()
        for (let i = 1; i < N - 1; i++) {
          const k = i < h ? i / h : (N - 1 - i) / (N - 1 - h)
          x[i] = x[h] * k
          y[i] = y[h] * k
        }
      }
    } else {
      const steps = 10
      const q = dt / steps
      const drag = Math.exp(-q * lerp(9, 1.8, bounce))
      const brush = s.held < 0 && enabled && !done && pointer.inside && hypot(pointer.x - s.px, pointer.y - s.py) < 160
      if (brush) {
        // brushing through strums it
        for (let i = 1; i < N - 1; i++) {
          const a = s.py - Y(i) - y[i]
          const b = pointer.y - Y(i) - y[i]
          if (a * b < 0 && abs(pointer.x - X(i, w)) < 20) vy[i] += clamp((pointer.y - s.py) * 24, -700, 700)
        }
      }
      for (let k = 0; k < steps; k++) {
        for (let i = 1; i < N - 1; i++) {
          vx[i] = (vx[i] + ((x[i - 1] + x[i + 1] - 2 * x[i]) * 12000 - x[i] * 30) * q) * drag + (vx[i - 1] + vx[i + 1] - 2 * vx[i]) * 0.06
          vy[i] = (vy[i] + ((y[i - 1] + y[i + 1] - 2 * y[i]) * 12000 - y[i] * 30) * q) * drag + (vy[i - 1] + vy[i + 1] - 2 * vy[i]) * 0.06
        }
        for (let i = 1; i < N - 1; i++) {
          x[i] += vx[i] * q
          y[i] += vy[i] * q
        }
        pull()
      }
      for (let i = 0; i < N; i++) if (abs(x[i]) + abs(y[i]) > 0.2 || abs(vx[i]) + abs(vy[i]) > 5) busy = true
      if (!busy) for (const a of [x, y, vx, vy]) a.fill(0)
    }
    s.px = pointer.x
    s.py = pointer.y

    /* at the end the rope leaves its right post and whips back to the left */
    const whip = done ? clamp((out - 0.08) / 0.42, 0, 1) : 0
    const spot = (u: number): [number, number] => {
      const f = clamp(u, 0, 1) * (N - 1)
      const i = min(N - 2, f | 0)
      const k = f - i
      const px = X(f, w) + x[i] + (x[i + 1] - x[i]) * k
      const py = Y(f) + y[i] + (y[i + 1] - y[i]) * k
      if (!whip) return [px, py]
      return [POST + (px - POST) * (1 - whip) ** 1.5, py + sin(u * 9 - out * 34) * 46 * u * sin(whip * PI) + whip * whip * 40 * u]
    }

    /* posts */
    ctx.globalAlpha = done ? max(0, 1 - out * 1.8) : 1
    const tall = H * 0.86
    ctx.fillStyle = 'rgba(0,0,0,.2)'
    for (const px of [POST / 2 + 1, w - POST / 2 - 1]) {
      ctx.beginPath()
      ctx.ellipse(px, UP + H * 0.95, 15, 4, 0, 0, TAU)
      ctx.fill()
    }
    for (const px of [1, w - POST + 1]) {
      const g = ctx.createLinearGradient(px, 0, px + POST - 2, 0)
      g.addColorStop(0, 'rgba(255,255,255,.3)')
      g.addColorStop(0.4, 'rgba(255,255,255,.05)')
      g.addColorStop(1, 'rgba(0,0,0,.45)')
      ctx.beginPath()
      ctx.roundRect(px, UP + H * 0.95 - tall, POST - 2, tall, [7, 7, 3, 3])
      ctx.fillStyle = postColor
      ctx.fill()
      ctx.fillStyle = g
      ctx.fill()
    }

    /* rope: a round body, then the lay of the strands across it */
    const long = w - POST * 2
    const bits = Math.ceil(long / (thickness * 0.55))
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const path = (a: number, b: number) => {
      ctx.beginPath()
      for (let i = 0; i <= 60; i++) ctx.lineTo(...spot(a + ((b - a) * i) / 60))
    }
    const cut = s.at
    const tint: [number, number, string][] = [
      [cut, 1, ropeColor],
      [0, cut, color],
    ]
    ctx.strokeStyle = 'rgba(0,0,0,.35)'
    ctx.lineWidth = thickness + 2
    path(0, 1)
    ctx.stroke()
    for (const [a, b, c] of tint) {
      if (b - a < 0.002) continue
      ctx.strokeStyle = c
      ctx.lineWidth = thickness
      path(a, b)
      ctx.stroke()
    }
    for (const pass of [0, 1]) {
      ctx.beginPath()
      ctx.strokeStyle = pass ? 'rgba(255,255,255,.3)' : 'rgba(40,15,0,.42)'
      ctx.lineWidth = thickness * (pass ? 0.12 : 0.13)
      for (let i = 0; i < bits; i++) {
        const u = (i + pass * 0.42) / bits
        const [ax, ay] = spot(u)
        const [bx, by] = spot(u + 0.7 / bits)
        const d = hypot(bx - ax, by - ay) || 1
        const nx = (-(by - ay) / d) * thickness * 0.44
        const ny = ((bx - ax) / d) * thickness * 0.44
        ctx.moveTo(ax + nx, ay + ny)
        ctx.quadraticCurveTo((ax + bx) / 2 + nx * 0.2, (ay + by) / 2 + ny * 0.2, bx - nx, by - ny)
      }
      ctx.stroke()
    }
    /* lashings round both posts */
    for (const u of [0, 1]) {
      const [px, py] = spot(u)
      if (u && whip) continue
      for (let k = -1; k < 2; k++) {
        ctx.beginPath()
        ctx.moveTo(px - (u ? -POST + 1 : POST - 1), py + k * thickness * 0.62 + 3)
        ctx.lineTo(px, py + k * thickness * 0.62 - 1)
        ctx.strokeStyle = 'rgba(0,0,0,.4)'
        ctx.lineWidth = thickness * 0.66
        ctx.stroke()
        ctx.strokeStyle = u ? ropeColor : color
        ctx.lineWidth = thickness * 0.54
        ctx.stroke()
      }
    }

    /* flag: hangs from the knot and swings behind it */
    let [kx, ky] = spot(cut)
    if (done) {
      const [ex, ey] = [X(N - 1, w), Y(N - 1)]
      kx = ex - out * 90
      ky = ey - out * 240 + out * out * 330
    }
    const i = clamp(Math.round(cut * (N - 1)), 1, N - 2)
    if (!reduced) {
      s.dflag += (-60 * s.flag - 5 * s.dflag - vx[i] * 0.06 + vy[i] * 0.03) * dt
      s.flag = clamp(s.flag + s.dflag * dt, -1.3, 1.3)
      if (abs(s.flag) + abs(s.dflag) > 0.02) busy = true
    }
    const kr = thickness * 0.95
    const text = `${Math.round(v * 100)}%`
    ctx.save()
    ctx.translate(kx, ky)
    ctx.globalAlpha = done ? clamp(2 - out * 2.4, 0, 1) : 1
    ctx.save()
    ctx.rotate(s.flag + (done ? out * 9 : 0))
    const fw = showValue ? 23 : 13
    const fh = showValue ? 40 : 30
    const top = kr * 0.7
    ctx.beginPath()
    ctx.moveTo(-fw, top)
    ctx.lineTo(fw, top)
    ctx.lineTo(fw, top + fh)
    ctx.lineTo(0, top + fh - 9)
    ctx.lineTo(-fw, top + fh)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    const cloth = ctx.createLinearGradient(-fw, top, fw, top + fh)
    cloth.addColorStop(0, 'rgba(0,0,0,.3)')
    cloth.addColorStop(0.35, 'rgba(255,255,255,.22)')
    cloth.addColorStop(0.65, 'rgba(0,0,0,.08)')
    cloth.addColorStop(1, 'rgba(0,0,0,.28)')
    ctx.fillStyle = cloth
    ctx.fill()
    if (showValue) {
      ctx.fillStyle = '#fff'
      ctx.font = '800 14px system-ui,sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(60,20,0,.7)'
      ctx.shadowBlur = 3
      ctx.fillText(text, 0, top + fh * 0.42)
      ctx.shadowBlur = 0
    }
    ctx.restore()
    /* knot: three turns of rope */
    ctx.rotate(atan2(y[i + 1] - y[i - 1], X(i + 1, w) - X(i - 1, w) + x[i + 1] - x[i - 1]) + (done ? out * 9 : 0))
    for (const [ox, oy, a, k] of [[-0.42, 0, 0.5, 1], [0.42, 0, -0.5, 1], [0, 0, 1.25, 1.12]]) {
      ctx.save()
      ctx.translate(ox * kr, oy * kr)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.ellipse(0, 0, kr * k, kr * 0.52, 0, 0, TAU)
      ctx.fillStyle = color
      ctx.fill()
      const g = ctx.createLinearGradient(0, -kr * 0.5, 0, kr * 0.5)
      g.addColorStop(0, 'rgba(255,255,255,.4)')
      g.addColorStop(0.5, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(50,15,0,.5)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = 'rgba(50,15,0,.5)'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.beginPath()
      for (let j = -2; j < 3; j++) {
        ctx.moveTo(j * kr * 0.36 - 2, -kr * 0.42 * cos(j * 0.6))
        ctx.lineTo(j * kr * 0.36 + 3, kr * 0.42 * cos(j * 0.6))
      }
      ctx.globalAlpha *= 0.5
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()

    /* dust */
    ctx.fillStyle = ropeColor
    s.dust = s.dust.filter((p) => {
      p[2] *= 1 - dt * 3
      p[3] = p[3] * (1 - dt * 3) + 160 * dt
      p[0] += p[2] * dt
      p[1] += p[3] * dt
      p[5] -= dt * 1.5
      if (p[5] <= 0) return false
      ctx.globalAlpha = p[5]
      ctx.beginPath()
      ctx.arc(p[0], p[1], p[4], 0, TAU)
      ctx.fill()
      return true
    })
    ctx.globalAlpha = 1
    return !reduced && busy
  }

  const press = (px: number, py: number) => {
    const k = clamp(Math.round(v * (N - 1)), 1, N - 2)
    const at = (i: number) => hypot(X(i, s.w) + s.x[i] - px, Y(i) + s.y[i] - py)
    let best = -1
    // the knot and its flag first, then any part of the rope
    if (abs(X(k, s.w) + s.x[k] - px) < 26 && py > Y(k) + s.y[k] - 26 && py < Y(k) + s.y[k] + 62) best = k
    else for (let i = 1; i < N - 1; i++) if (at(i) < thickness / 2 + 14 && (best < 0 || at(i) < at(best))) best = i
    if (best < 0) return false
    s.held = best
    s.gx = X(best, s.w) + s.x[best] - px
    s.gy = Y(best) + s.y[best] - py
    return true
  }
  const poke = (dir: number) => {
    const k = clamp(Math.round(v * (N - 1)), 3, N - 4)
    for (let i = -3; i < 4; i++) {
      s.vx[k + i] += dir * 1600
      s.vy[k + i] += dir ? 0 : 1800
    }
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.75}
      play={enabled}
      w="100%"
      h={H}
      bleed={[UP, 0, UP, 0]}
      label={label}
      value={v}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
