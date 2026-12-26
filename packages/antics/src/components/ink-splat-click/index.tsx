import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface InkSplatClickProps extends AnticProps {
  /** The surface to splat. It keeps every click. */
  children: ReactNode
  /** Ink colours, used in turn. */
  colors?: string[]
  /** Radius of a quick click's splat in px. Default 34. */
  size?: number
  /** How many times bigger a fully held splat is. Default 3. */
  maxGrowth?: number
  /** Seconds of holding for the biggest splat. Default 1.2. */
  holdTime?: number
  /** How far the ink runs down, 0 to 2. Default 1. */
  drip?: number
  /** Seconds before a splat has dried away. Default 7. */
  life?: number
  className?: string
  style?: CSSProperties
}

interface Splat {
  x: number
  y: number
  r: number
  c: number
  age: number
  /** Outline for a radius of 1. */
  shape: Path2D
  /** Runs of ink: where they start (in radii), how wide and how long. */
  runs: { x: number; y: number; w: number; l: number; v: number }[]
}

const MAX_SPLATS = 14
const COLORS = ['#7c4dff', '#ff3d81', '#00c2a8', '#ffb020']

/** A blot with arms and flung drops. Everything winds the same way, so it fills as one shape. */
function blot() {
  const p = new Path2D()
  const n = 26
  const r = Array.from({ length: n }, () => rand(0.56, 0.7))
  const at = (i: number) => [Math.cos((i * TAU) / n) * r[i % n], Math.sin((i * TAU) / n) * r[i % n]]
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i)
    const [X, Y] = at(i + 1)
    if (i) p.quadraticCurveTo(x, y, (x + X) / 2, (y + Y) / 2)
    else p.moveTo((x + X) / 2, (y + Y) / 2)
  }
  const arms = 13
  for (let i = 0; i < arms; i++) {
    const a = ((i + rand(-0.35, 0.35)) * TAU) / arms
    const d = rand(0.72, 1.3)
    const tip = rand(0.045, 0.12)
    const c = Math.cos(a)
    const s = Math.sin(a)
    const pt = (u: number, v: number) => [c * u - s * v, s * u + c * v] as const
    const root = tip + 0.09
    p.moveTo(...pt(0.45, -root * 1.5))
    p.quadraticCurveTo(...pt(0.68, -tip * 0.55), ...pt(d, -tip * 0.6))
    p.lineTo(...pt(d, tip * 0.6))
    p.quadraticCurveTo(...pt(0.68, tip * 0.55), ...pt(0.45, root * 1.5))
    p.closePath()
    const [x, y] = pt(d, 0)
    p.moveTo(x, y)
    p.arc(x, y, tip, 0, TAU)
    if (i % 2) {
      const far = d + rand(0.18, 0.55)
      const small = rand(0.02, 0.075)
      p.moveTo(c * far, s * far)
      p.ellipse(c * far, s * far, small * 1.6, small, a, 0, TAU)
    }
  }
  return p
}

/**
 * Click and ink splats on the page, runs down it and dries away. Hold first
 * and a drop swells under the pointer: let go for a far bigger blot.
 */
export function InkSplatClick({
  children,
  colors = COLORS,
  size = 34,
  maxGrowth = 3,
  holdTime = 1.2,
  drip = 1,
  life = 7,
  className,
  style,
  ...schedule
}: InkSplatClickProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ splats: [] as Splat[], next: 0, hold: -1, x: 0, y: 0, met: false, down: false, w: 0 }).current

  const splat = (x: number, y: number, r: number) => {
    if (s.splats.length >= MAX_SPLATS) s.splats.shift()
    const runs = Array.from({ length: 3 + ((Math.random() * 2) | 0) }, (_, i) => {
      const at = (i - 1.5) * 0.3 + rand(-0.12, 0.12)
      return { x: at, y: 0.35, w: rand(0.055, 0.11), l: rand(0.6, 2.1), v: rand(0.5, 1.4) }
    })
    s.splats.push({ x, y, r, c: s.next++, age: 0, shape: blot(), runs })
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 20 || h < 20) return false // hidden for now: keep everything where it is
    ctx.clearRect(0, 0, w, h)
    if (!s.met && w !== s.w) {
      // one is there from the start and stays until the first click
      s.splats.length = s.next = 0
      splat(w * 0.7, h * 0.36, size * 1.9)
      s.splats[0].age = 1.6
    }
    s.w = w
    const grown = (hold: number) => size * (1 + (maxGrowth - 1) * clamp(hold / Math.max(holdTime, 0.05), 0, 1))
    if (pointer.down) {
      if (!s.down && pointer.inside) s.hold = 0
      else if (s.hold >= 0) s.hold += dt
      if (s.hold >= 0) {
        s.x = clamp(pointer.x, 0, w)
        s.y = clamp(pointer.y, 0, h)
      }
    } else if (s.hold >= 0) {
      s.met = true
      splat(s.x, s.y, grown(s.hold))
      s.hold = -1
    }
    s.down = pointer.down

    for (let i = 0; i < s.splats.length; i++) {
      const p = s.splats[i]
      if (s.met) p.age += dt
      if (p.age > life) {
        s.splats.splice(i--, 1)
        continue
      }
      const u = reduced ? 1 : clamp(p.age / 0.16, 0, 1)
      const k = p.r * (1 - (1 - u) ** 3) * (1 + 0.12 * Math.sin(u * Math.PI))
      const wet = clamp(1 - p.age / (life * 0.7), 0, 1)
      const whole = new Path2D()
      whole.addPath(p.shape, new DOMMatrix([k, 0, 0, k, p.x, p.y]))
      const flow = reduced ? 2 : p.age
      for (const run of p.runs) {
        const l = run.l * p.r * drip * (1 - Math.exp(-Math.max(0, flow - 0.12) * run.v)) * 0.75
        const rw = run.w * k
        const top = p.y + run.y * k
        whole.roundRect(p.x + run.x * k - rw * 0.8, top, rw * 1.6, l + 0.2 * k, rw * 0.8)
        // a heavier bead at the bottom of the run
        whole.moveTo(p.x + run.x * k, top + l + 0.2 * k)
        whole.ellipse(p.x + run.x * k, top + l + 0.14 * k, rw * 1.1, rw * 1.5, 0, 0, TAU)
      }
      const color = colors[p.c % colors.length] || '#7c4dff'
      ctx.globalAlpha = clamp((life - p.age) / (life * 0.3), 0, 1)
      ctx.fillStyle = `color-mix(in srgb,${color},#000 38%)`
      ctx.translate(0, 1 + p.r * 0.025)
      ctx.fill(whole)
      ctx.translate(0, -1 - p.r * 0.025)
      const g = ctx.createRadialGradient(p.x - k * 0.2, p.y - k * 0.3, 0, p.x, p.y, k * 1.1)
      g.addColorStop(0, `color-mix(in srgb,${color},#fff ${(18 * wet).toFixed(0)}%)`)
      g.addColorStop(1, color)
      ctx.fillStyle = g
      ctx.fill(whole)
      // wet shine, gone once it is dry
      ctx.globalAlpha *= wet * 0.75
      ctx.strokeStyle = '#fff'
      ctx.lineCap = 'round'
      ctx.lineWidth = k * 0.06
      ctx.beginPath()
      ctx.arc(p.x, p.y, k * 0.44, 3.5, 4.35)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(p.x, p.y, k * 0.44, 4.62, 4.66)
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    if (s.hold >= 0) {
      // the drop swelling under the pointer
      const r = grown(s.hold) * 0.42
      const full = s.hold >= holdTime ? 0.05 : 0.02
      const wob = reduced ? 0 : full * Math.sin(t * 16)
      const color = colors[s.next % colors.length] || '#7c4dff'
      const g = ctx.createRadialGradient(s.x - r * 0.35, s.y - r * 0.4, r * 0.05, s.x, s.y, r)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.22, `color-mix(in srgb,${color},#fff 25%)`)
      g.addColorStop(0.7, color)
      g.addColorStop(1, `color-mix(in srgb,${color},#000 45%)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.ellipse(s.x, s.y, r * (1 + wob), r * (1 - wob), 0, 0, TAU)
      ctx.fill()
      return true
    }
    return s.met && s.splats.length > 0
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
