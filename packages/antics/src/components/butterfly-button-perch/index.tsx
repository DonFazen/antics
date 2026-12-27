import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ButterflyButtonPerchProps extends AnticProps {
  /** The area they fly around in. */
  children?: ReactNode
  /** Which elements inside they like to sit on, as a CSS selector. */
  selector?: string
  /** How many butterflies. Default 6. */
  count?: number
  /** Wing length in px. Default 26. */
  size?: number
  /** Flying speed in px per second. Default 150. */
  speed?: number
  /** How easily they take fright, 0 (tame) to 2. Default 1. */
  shyness?: number
  /** Wing colours, used in turn. */
  wingColors?: string[]
  /** Called when one lands on the cursor. */
  onLand?: () => void
  className?: string
  style?: CSSProperties
}

interface Fly {
  x: number
  y: number
  vx: number
  vy: number
  /** Heading, and wing phase. */
  a: number
  beat: number
  /** What it is heading for: a spot on an element, the cursor, or open air. */
  goal: 'perch' | 'hand' | 'air'
  gx: number
  gy: number
  el: Element | null
  /** Place on the element or around the finger. */
  u: number
  sat: boolean
  wait: number
}

const { min, max, abs, hypot, sin, cos, atan2, PI } = Math
const PAD = 70
const WINGS = ['#ff9f2e', '#4fa8ff', '#ff6fae', '#ffd84a', '#8f7bff', '#4fd6a4']

/**
 * Butterflies settle on your buttons and badges and slowly fan their wings.
 * Hold the cursor still and they come and sit on it, and you can carry them
 * if you move gently. Rush at them, or click, and they burst into the air.
 */
export function ButterflyButtonPerch({
  children,
  selector = 'button, a, input, [data-perch]',
  count = 6,
  size = 26,
  speed = 150,
  shyness = 1,
  wingColors = WINGS,
  onLand,
  className,
  style,
  ...schedule
}: ButterflyButtonPerchProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({ flies: [] as Fly[], still: 0, was: false, fear: 0 }).current

  const draw = ({ ctx, canvas, w, h, dt, t, pointer: p, reduced }: Frame) => {
    if (!host.current || w < PAD * 2) return false
    const o = canvas.getBoundingClientRect()
    const spots = [...host.current.querySelectorAll(selector)]
    /** Pick somewhere to sit, away from the others. */
    const settle = (f: Fly) => {
      f.sat = false
      f.wait = rand(6, 14)
      f.goal = spots.length ? 'perch' : 'air'
      for (let k = 0; k < 8; k++) {
        f.el = spots[(rand() * spots.length) | 0] ?? null
        f.u = rand(0.12, 0.88)
        const wide = f.el?.getBoundingClientRect().width ?? 0
        if (!s.flies.some((q) => q !== f && q.el === f.el && q.goal === 'perch' && abs(q.u - f.u) * wide < size * 1.5)) break
      }
      f.gx = rand(PAD, w - PAD)
      f.gy = rand(PAD, h * 0.6)
    }
    const flee = (f: Fly, x: number, y: number, power: number) => {
      const a = atan2(f.y - y, f.x - x) + rand(-0.7, 0.7)
      f.sat = false
      f.goal = 'air'
      f.el = null
      f.wait = rand(0.7, 1.9)
      f.vx = cos(a) * power
      f.vy = sin(a) * power * 0.7 - power * 0.45
      f.gx = clamp(f.x + cos(a) * 320, 30, w - 30)
      f.gy = clamp(f.y + sin(a) * 200 - 110, 24, h - 40)
    }
    while (s.flies.length > count) s.flies.pop()
    while (s.flies.length < count) {
      const f: Fly = { x: rand(0, w), y: rand(0, h * 0.4), vx: 0, vy: 0, a: 0, beat: rand(0, 9), goal: 'air', gx: 0, gy: 0, el: null, u: 0, sat: false, wait: 0 }
      s.flies.push(f)
      settle(f)
      // half of them are already sitting when you arrive
      if (reduced || s.flies.length % 2) f.sat = true
    }

    /* the cursor: calm draws them in, a rush or a click scares them */
    const pace = hypot(p.vx, p.vy)
    s.still = p.inside && pace < 55 ? s.still + dt : 0
    const click = p.down && !s.was
    s.was = p.down
    s.fear = max(0, s.fear - dt)
    if (!reduced && p.inside) {
      if (click) {
        s.fear = 1.6
        for (const f of s.flies) if (hypot(f.x - p.x, f.y - p.y) < 260) flee(f, p.x, p.y + 20, rand(420, 760))
      } else if (pace > 850 / (shyness + 0.01)) {
        s.fear = 0.8
        for (const f of s.flies) if (f.goal !== 'air' && hypot(f.x - p.x, f.y - p.y) < 100) flee(f, p.x, p.y, rand(260, 420))
      }
    }
    if (s.still > 0.45 && !s.fear && !reduced) {
      const guests = s.flies.filter((f) => f.goal === 'hand')
      if (guests.length < min(5, count)) {
        const f = s.flies.filter((q) => q.goal !== 'hand').sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0]
        if (f) {
          f.goal = 'hand'
          f.sat = false
          f.el = null
          f.u = [0, 1, -1, 2, -2].find((n) => !guests.some((q) => q.u === n)) ?? 0
          s.still = 0.1 // the next one follows a moment later
        }
      }
    }

    ctx.clearRect(0, 0, w, h)
    s.flies.forEach((f, i) => {
      let lean = 0
      if (f.goal === 'hand') {
        f.gx = p.x + f.u * size * 1.02
        f.gy = p.y - size * 0.55 - (abs(f.u) === 1 ? size * 0.62 : f.u ? -size * 0.35 : 0)
        lean = f.u * 0.32
        if (!p.inside) settle(f)
      } else if (f.goal === 'perch') {
        const r = f.el?.isConnected ? f.el.getBoundingClientRect() : null
        if (r) {
          f.gx = r.left - o.left + r.width * f.u
          f.gy = r.top - o.top - size * 0.3
          lean = (f.u - 0.5) * 0.7
        } else settle(f)
      }
      const dx = f.gx - f.x
      const dy = f.gy - f.y
      const d = hypot(dx, dy)
      if (f.sat) {
        // it holds on, also when the page or the finger moves a little
        f.x = f.gx
        f.y = f.gy
        f.vx = f.vy = 0
        f.a += (lean - f.a) * (reduced ? 1 : min(1, dt * 8))
        f.beat += dt * 1.5
        if (f.goal !== 'hand' && !reduced && (f.wait -= dt) < 0) settle(f)
      } else {
        const pull = min(1, d / 60)
        const go = speed * (f.goal === 'air' ? 1.5 : 1) * (0.25 + 0.75 * pull)
        const flit = pull * speed * 0.75
        f.vx += ((dx / (d + 1)) * go + sin(t * 5.1 + i * 2.2) * flit - f.vx) * min(1, dt * 4)
        f.vy += ((dy / (d + 1)) * go + sin(t * 7.7 + i * 3.1) * flit - f.vy) * min(1, dt * 4)
        f.x = clamp(f.x + f.vx * dt, 14, w - 14)
        f.y = clamp(f.y + f.vy * dt, 14, h - 14)
        f.beat += dt * 24
        const want = clamp(f.vx * 0.006, -1, 1)
        f.a += (want - f.a) * min(1, dt * 7)
        if (f.goal === 'air') {
          f.wait -= dt
          if (f.wait < 0 || d < 24) settle(f)
        } else if (d < 5) {
          f.sat = true
          f.beat = PI / 2
          if (f.goal === 'hand') onLand?.()
        }
      }
      // wings: a quick beat in the air, a slow fan at rest
      const open = f.sat ? 0.62 + 0.36 * sin(f.beat) : abs(sin(f.beat)) * 0.85 + 0.15
      paint(ctx, f, size, reduced ? 0.9 : open, wingColors[i % (wingColors.length || 1)] ?? WINGS[0])
    })
    return !reduced && count > 0
  }

  const { ref } = useAnticCanvas(draw, enabled)
  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={PAD} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function paint(ctx: CanvasRenderingContext2D, f: Fly, k: number, open: number, color: string) {
  ctx.save()
  ctx.translate(f.x, f.y)
  ctx.rotate(f.a)
  ctx.lineJoin = 'round'
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side * open, 1)
    ctx.beginPath() // hind wing
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(k * 0.5, -k * 0.05, k * 0.82, k * 0.22, k * 0.66, k * 0.55)
    ctx.bezierCurveTo(k * 0.5, k * 0.82, k * 0.12, k * 0.62, 0, k * 0.1)
    const wing = new Path2D()
    wing.moveTo(0, -k * 0.04)
    wing.bezierCurveTo(k * 0.12, -k * 0.62, k * 0.66, -k * 0.98, k * 0.98, -k * 0.78)
    wing.bezierCurveTo(k * 1.16, -k * 0.5, k * 0.76, k * 0.06, 0, k * 0.1)
    ctx.lineWidth = k * 0.085
    ctx.strokeStyle = '#1d1426'
    const glow = ctx.createRadialGradient(0, 0, k * 0.08, 0, 0, k * 1.15)
    glow.addColorStop(0, 'rgba(255,255,255,.6)')
    glow.addColorStop(0.42, 'rgba(255,255,255,0)')
    glow.addColorStop(0.72, 'rgba(29,20,38,.1)')
    glow.addColorStop(1, 'rgba(29,20,38,.85)')
    for (const path of [null, wing]) {
      for (const paint of [color, glow]) {
        ctx.fillStyle = paint
        if (path) ctx.fill(path)
        else ctx.fill()
      }
      if (path) ctx.stroke(path)
      else ctx.stroke()
    }
    // veins and the pale dots along the edge
    ctx.lineWidth = k * 0.03
    ctx.beginPath()
    for (const [x, y] of [[0.84, -0.72], [0.86, -0.4], [0.62, -0.1], [0.56, 0.5]]) {
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(x * k * 0.45, y * k * 0.7, x * k, y * k)
    }
    ctx.stroke()
    ctx.fillStyle = '#fff'
    for (const [x, y, r] of [[0.9, -0.7, 0.055], [0.93, -0.53, 0.045], [0.84, -0.34, 0.04], [0.6, 0.44, 0.045]]) {
      ctx.beginPath()
      ctx.arc(x * k, y * k, r * k, 0, 7)
      ctx.fill()
    }
    ctx.restore()
    // feeler
    ctx.strokeStyle = '#3a2b46'
    ctx.lineWidth = k * 0.045
    ctx.beginPath()
    ctx.moveTo(0, -k * 0.3)
    ctx.quadraticCurveTo(side * k * 0.08, -k * 0.62, side * k * 0.26, -k * 0.72)
    ctx.stroke()
  }
  ctx.fillStyle = '#2a1d35'
  ctx.beginPath()
  ctx.ellipse(0, k * 0.08, k * 0.075, k * 0.42, 0, 0, 7)
  ctx.arc(0, -k * 0.32, k * 0.1, 0, 7)
  ctx.fill()
  ctx.restore()
}
