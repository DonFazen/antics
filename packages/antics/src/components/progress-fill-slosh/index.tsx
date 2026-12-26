import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ProgressFillSloshProps extends AnticProps {
  /** Real progress, 0 to 1. At 1 `children` show instead. */
  value: number
  children?: ReactNode
  /** Height of the tank in px. Default 104. */
  height?: number
  /** Colour of the liquid. */
  color?: string
  glassColor?: string
  /** Float a rubber duck in the tank. Default true. */
  duck?: boolean
  duckColor?: string
  /** Print the percentage on the glass. Default true. */
  showValue?: boolean
  /** How lively the liquid is. Default 1. */
  slosh?: number
  /** Accessible name of the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

const N = 60 // columns of liquid surface
const TOP = 74 // canvas reach above the tank
const SIDE = 26
const GRAVITY = 1300
const { abs, min, max, hypot } = Math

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

/** A rubber duck, facing right, sitting on the waterline at 0, 0. */
function drawDuck(ctx: CanvasRenderingContext2D, r: number, color: string) {
  const shade = ctx.createLinearGradient(0, -r * 1.5, 0, r * 0.7)
  shade.addColorStop(0, 'rgba(255,255,255,.45)')
  shade.addColorStop(0.45, 'rgba(255,255,255,0)')
  shade.addColorStop(1, 'rgba(150,60,0,.4)')
  ctx.beginPath()
  ctx.moveTo(-r * 1.25, -r * 0.55)
  ctx.quadraticCurveTo(-r * 0.7, -r * 0.1, -r * 0.1, -r * 0.35)
  ctx.quadraticCurveTo(r * 1.15, -r * 0.6, r, r * 0.15)
  ctx.quadraticCurveTo(r * 0.75, r * 0.72, -r * 0.1, r * 0.68)
  ctx.quadraticCurveTo(-r * 1.25, r * 0.62, -r * 1.25, -r * 0.55)
  ctx.moveTo(r * 1.13, -r * 0.92)
  ctx.arc(r * 0.5, -r * 0.92, r * 0.63, 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
  ctx.fillStyle = shade
  ctx.fill()
  ctx.fillStyle = '#ff7a1a'
  ctx.beginPath()
  ctx.moveTo(r * 1.02, -r * 1.12)
  ctx.quadraticCurveTo(r * 1.7, -r * 1.02, r * 1.62, -r * 0.82)
  ctx.quadraticCurveTo(r * 1.35, -r * 0.62, r * 1.0, -r * 0.68)
  ctx.fill()
  ctx.strokeStyle = 'rgba(140,70,0,.45)'
  ctx.lineWidth = r * 0.09
  ctx.beginPath()
  ctx.arc(-r * 0.28, -r * 0.12, r * 0.42, 0.25, 2.7)
  ctx.stroke()
  ctx.fillStyle = '#20222e'
  ctx.beginPath()
  ctx.arc(r * 0.72, -r * 1.06, r * 0.115, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(r * 0.76, -r * 1.1, r * 0.045, 0, TAU)
  ctx.fill()
}

/**
 * A progress bar that is a glass tank. The level is the real percentage; the
 * liquid sloshes when the tank is dragged, and a rubber duck can be thrown in.
 */
export function ProgressFillSlosh({
  value,
  children,
  height = 104,
  color = '#2fb4ff',
  glassColor = '#b9cdea',
  duck = true,
  duckColor = '#ffd23f',
  showValue = true,
  slosh = 1,
  label = 'Loading',
  className,
  style,
  ...schedule
}: ProgressFillSloshProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const done = v >= 1
  const s = useRef({
    y: new Float32Array(N), // surface height above the level, and its speed
    v: new Float32Array(N),
    level: -1,
    ox: 0,
    vx: 0,
    grab: '' as '' | 'tank' | 'duck',
    gx: 0,
    gy: 0,
    d: { x: 0.3, y: 0, vx: 0, vy: 0, a: 0, wet: true },
    drops: [] as number[][],
    w: 0,
  }).current
  const r = clamp(height * 0.18, 10, 28)

  const splash = (x: number, y: number, n: number, power: number) => {
    while (n-- > 0 && s.drops.length < 80) s.drops.push([x + rand(-8, 8), y, rand(-1, 1) * power * 0.6, -rand(0.3, 1) * power, rand(1.4, 3.6)])
  }

  const draw = ({ ctx, w, dt, pointer, reduced }: Frame, out: number) => {
    const { y, d } = s
    const W = (s.w = w - SIDE * 2)
    if (W < 20) return false
    const inner = height - 6
    const lift = reduced || s.level < 0 ? v : s.level + (v - s.level) * min(1, dt * 7)
    const rising = abs(lift - v) > 0.001
    s.level = rising ? lift : v
    const flat = TOP + 3 + inner * (1 - s.level)
    const col = (x: number) => clamp(Math.round((x / W) * (N - 1)), 0, N - 1)
    if (!pointer.down) {
      if (s.grab === 'duck') {
        d.vx = clamp(pointer.vx, -900, 900)
        d.vy = clamp(pointer.vy, -900, 900)
        d.wet = false
      }
      s.grab = ''
    }

    /* the tank follows the hand a little way, and springs back */
    const before = s.vx
    if (reduced) s.ox = s.vx = 0
    else if (s.grab === 'tank' && dt) {
      const to = clamp(pointer.x - s.gx, -SIDE + 2, SIDE - 2)
      const nv = (to - s.ox) * min(1 / dt, 26)
      s.ox += nv * dt
      s.vx = nv
    } else {
      s.vx += (-420 * s.ox - 26 * s.vx) * dt
      s.ox = clamp(s.ox + s.vx * dt, -SIDE + 2, SIDE - 2)
    }
    const push = clamp((s.vx - before) * slosh, -900, 900)

    /* liquid: a row of springs, thrown against the wall the tank moves away from */
    let moving = rising || !!s.grab || abs(s.ox) + abs(s.vx) > 0.5 || s.drops.length > 0
    if (reduced) y.fill(0)
    else {
      if (pointer.inside && !s.grab && !done) {
        const px = pointer.x - SIDE - s.ox
        if (px > 0 && px < W && abs(pointer.y - flat) < 22) s.v[col(px)] += clamp(pointer.vy * 0.5 + abs(pointer.vx) * 0.12, -260, 260) * slosh
      }
      const sub = dt / 4
      const room = max(4, inner * (1 - s.level) + 26)
      for (let k = 0; k < 4; k++) {
        let mean = 0
        for (let i = 0; i < N; i++) {
          const a = y[i ? i - 1 : 0]
          const b = y[i < N - 1 ? i + 1 : i]
          s.v[i] += (3400 * (a + b - 2 * y[i]) - 16 * y[i] - 1.7 * s.v[i]) * sub - (i / (N - 1) - 0.5) * push * 0.62
        }
        for (let i = 0; i < N; i++) mean += (y[i] += s.v[i] * sub) / N
        for (let i = 0; i < N; i++) y[i] = clamp(y[i] - mean, -inner * s.level * 0.85, room)
      }
      for (const i of [0, 3, N - 4, N - 1]) {
        // over the rim it goes
        if (flat - y[i] < TOP && s.v[i] > 60 && Math.random() < 0.5) {
          splash(SIDE + s.ox + (i / (N - 1)) * W, TOP - 2, 2, min(330, s.v[i] + 120))
          s.v[i] *= 0.8
        }
      }
      for (let i = 0; i < N; i++) if (abs(y[i]) > 0.15 || abs(s.v[i]) > 3) moving = true
      if (!moving) {
        y.fill(0)
        s.v.fill(0)
      }
    }

    /* duck */
    if (duck) {
      const lo = r * 1.35
      const hi = W - r * 1.7
      if (d.x < 1) d.x = W * 0.3
      if (s.grab === 'duck') {
        d.x = clamp(pointer.x - SIDE + s.gx, lo, hi)
        d.y = clamp(pointer.y + s.gy, 18 + r, TOP + height - r)
        d.a += (clamp(pointer.vx * 0.0012, -0.7, 0.7) - d.a) * min(1, dt * 12)
        d.vy = 0
      } else {
        const i = col(d.x)
        const slope = ((y[min(N - 1, i + 3)] - y[max(0, i - 3)]) / W) * (N / 6)
        const sea = min(flat - y[i], TOP + height - 3 - r * 0.68)
        if (reduced) d.y = sea
        else {
          const deep = d.y - sea
          if (deep > 0 && !d.wet) {
            // splashdown
            const hit = min(700, d.vy)
            for (let j = -4; j <= 4; j++) s.v[clamp(i + j, 0, N - 1)] += (abs(j) < 2 ? -1 : 0.7) * hit * 0.9 * slosh
            splash(SIDE + d.x, sea, hit / 26, hit * 0.75)
            d.wet = true
          }
          if (deep < -r * 1.4) d.wet = false
          const float = deep > -r * 0.5 || d.wet
          d.vy += (float ? -deep * 190 - d.vy * 11 : GRAVITY) * dt
          d.vx += (float ? -slope * 900 - d.vx * 1.6 : 0) * dt
          d.x += d.vx * dt
          d.y += d.vy * dt
          if (d.x < lo || d.x > hi) d.vx *= -0.5
          d.x = clamp(d.x, lo, hi)
          d.y = max(20 + r, d.y)
          d.a += (clamp(float ? -slope * 1.2 : d.vx * 0.001, -0.8, 0.8) - d.a) * min(1, dt * 9)
          if (abs(d.vy) + abs(d.vx) > 4 || !float) moving = true
        }
      }
    }

    /* paint */
    const x0 = SIDE + s.ox
    const fade = done ? max(0, 1 - out * 2.4) : 1
    const tank = () => {
      ctx.beginPath()
      ctx.roundRect(x0 + 1.5, TOP + 1.5, W - 3, height - 3, min(18, height * 0.24))
    }
    const surface = (dip: number, close: boolean) => {
      ctx.beginPath()
      if (close) ctx.moveTo(x0, TOP + height)
      for (let i = 0; i < N; i++) ctx.lineTo(x0 + (i / (N - 1)) * W, flat - y[i] * (dip ? 0.75 : 1) + dip)
      if (close) ctx.lineTo(x0 + W, TOP + height)
    }
    const paintDuck = () => {
      ctx.save()
      ctx.translate(SIDE + (s.grab === 'duck' ? 0 : s.ox) + d.x, d.y - (done ? out * 260 - out * out * 420 : 0))
      ctx.rotate(d.a + (done ? out * 7 : 0))
      ctx.globalAlpha = done ? clamp(2.4 - out * 3, 0, 1) : 1
      drawDuck(ctx, r, duckColor)
      ctx.restore()
    }
    ctx.globalAlpha = fade * 0.13
    ctx.fillStyle = glassColor
    tank()
    ctx.fill()
    ctx.save()
    tank()
    ctx.clip()
    // a paler sheet at the back, seen over the front edge of the liquid
    ctx.fillStyle = color
    ctx.globalAlpha = fade * 0.45
    surface(-5, true)
    ctx.fill()
    ctx.restore()
    if (duck && s.grab !== 'duck') paintDuck()
    ctx.save()
    tank()
    ctx.clip()
    ctx.globalAlpha = fade * 0.82
    ctx.fillStyle = color
    surface(0, true)
    ctx.fill()
    const deep = ctx.createLinearGradient(0, flat, 0, TOP + height)
    deep.addColorStop(0, 'rgba(255,255,255,.28)')
    deep.addColorStop(0.3, 'rgba(255,255,255,0)')
    deep.addColorStop(1, 'rgba(0,10,60,.42)')
    ctx.fillStyle = deep
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.globalAlpha = fade * 0.75
    surface(0, false)
    ctx.stroke()
    ctx.restore()

    ctx.strokeStyle = glassColor
    ctx.lineWidth = 3
    ctx.globalAlpha = fade * 0.85
    tank()
    ctx.stroke()
    ctx.strokeStyle = '#fff'
    ctx.lineCap = 'round'
    ctx.lineWidth = 4
    ctx.globalAlpha = fade * 0.4
    ctx.beginPath()
    ctx.moveTo(x0 + 12, TOP + height * 0.28)
    ctx.lineTo(x0 + 12, TOP + height * 0.62)
    ctx.moveTo(x0 + 24, TOP + 9)
    ctx.lineTo(x0 + W * 0.3, TOP + 9)
    ctx.stroke()
    if (showValue && !done) {
      ctx.globalAlpha = 1
      ctx.font = `800 ${Math.round(height * 0.3)}px system-ui,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff'
      ctx.shadowColor = 'rgba(0,20,60,.6)'
      ctx.shadowBlur = 6
      ctx.fillText(`${Math.round(v * 100)}%`, x0 + W / 2, TOP + height / 2 + 1)
      ctx.shadowBlur = 0
    }
    if (duck && s.grab === 'duck') paintDuck()

    /* drops in the air */
    if (done && out < 0.12 && !reduced) splash(SIDE + rand(0, W), TOP + 4, 9, 380)
    ctx.fillStyle = color
    s.drops = s.drops.filter((p) => {
      p[3] += GRAVITY * 0.8 * dt
      p[0] += p[2] * dt
      p[1] += p[3] * dt
      const x = p[0] - x0
      if (!done && x > 0 && x < W && p[1] > flat && p[3] > 0) return false
      if (p[1] > TOP + height + 24) return false
      ctx.globalAlpha = clamp(min(TOP + height + 24 - p[1], p[0], w - p[0]) / 16, 0, 1) * (done ? clamp(2.6 - out * 3, 0, 1) : 1)
      ctx.beginPath()
      ctx.ellipse(p[0], p[1], p[4], p[4] * (1 + min(0.8, hypot(p[2], p[3]) / 500)), Math.atan2(-p[2], p[3]), 0, TAU)
      ctx.fill()
      return true
    })
    ctx.globalAlpha = 1
    return !reduced && (moving || done)
  }

  const press = (x: number, y: number) => {
    const { d } = s
    const dx = x - SIDE - s.ox - d.x
    const dy = y - d.y
    if (duck && hypot(dx - r * 0.2, dy + r * 0.5) < r * 1.9) {
      s.grab = 'duck'
      s.gx = -dx - s.ox
      s.gy = -dy
    } else {
      if (x < SIDE || x > SIDE + s.w || y < TOP || y > TOP + height) return false
      s.grab = 'tank'
      s.gx = x - s.ox
    }
    return true
  }
  const poke = (dir: number) => {
    if (dir) s.vx += dir * 520
    else {
      s.d.vy = -520
      s.d.wet = false
    }
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.95}
      play={enabled}
      w="100%"
      h={height}
      bleed={[TOP, SIDE, 26, SIDE]}
      label={label}
      value={v}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
