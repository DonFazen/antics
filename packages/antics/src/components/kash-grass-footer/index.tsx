import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface KashGrassFooterProps extends AnticProps {
  /** The element the grass grows on, usually a footer. */
  children: ReactNode
  /** Stalks per 100 px of width. Default 10. */
  density?: number
  /** Height of the tallest stalks in px, at most 70. Default 56. */
  height?: number
  /** Colour of the feathery plumes and seeds. Default a warm white. */
  color?: string
  /** Colour of the stems and blades. Default sage green. */
  stemColor?: string
  /** Strength of the ambient breeze, 0 to 1. At 0 the grass only moves when touched. Default 1. */
  breeze?: number
  className?: string
  style?: CSSProperties
}

interface Stalk {
  /** Position along the edge, 0..1. */
  u: number
  /** Height as a share of `height`. */
  h: number
  /** Lean in radians, on a spring. */
  a: number
  av: number
  /** The lean it grew with. */
  rest: number
  cool: number
  tx: number
  ty: number
}
interface Seed {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  phase: number
}

const TOP = 104 // canvas reach above the element
const SIDE = 28 // and to each side
const MAX_STALKS = 80
const MAX_SEEDS = 40

/**
 * Feathery white kash grass along the top edge of whatever you wrap. It sways
 * in a light breeze, leans away from the cursor, and a quick brush through the
 * plumes shakes loose fluffy seeds that float off.
 */
export function KashGrassFooter({
  children,
  density = 10,
  height = 56,
  color = '#f7f2e6',
  stemColor = '#93a46b',
  breeze = 1,
  className,
  style,
  ...schedule
}: KashGrassFooterProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ stalks: [] as Stalk[], seeds: [] as Seed[], drift: 0, qx: -1e4 }).current

  const shed = (k: Stalk, vx: number) => {
    if (s.seeds.length < MAX_SEEDS) {
      s.seeds.push({ x: k.tx, y: k.ty, vx: vx + rand(-18, 18), vy: rand(-50, -18), life: rand(2.5, 4), phase: rand(0, 6) })
    }
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const span = w - SIDE * 2
    if (span <= 0) return false
    const tall = Math.min(height, 70)
    const n = clamp(Math.round((span * density) / 100), 3, MAX_STALKS)
    if (s.stalks.length !== n) {
      s.stalks = Array.from({ length: n }, (_, i) => {
        const rest = rand(-0.13, 0.13)
        return { u: (i + rand(0.15, 0.85)) / n, h: rand(0.55, 1), a: rest, av: 0, rest, cool: 0, tx: 0, ty: 0 }
      })
    }
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'

    const speed = Math.hypot(pointer.vx, pointer.vy)
    // where the cursor was last frame: a fast brush can cross many stalks in one go
    const qx = s.qx < -1e3 ? pointer.x : s.qx
    s.qx = pointer.x
    const lo = Math.min(qx, pointer.x)
    const hi = Math.max(qx, pointer.x)
    let busy = false

    /* stems and blades; the spring that leans each stalk */
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const k = s.stalks[i]
      const x = SIDE + span * k.u
      const len = tall * k.h
      if (reduced) {
        k.a = k.rest
      } else {
        let target = k.rest + breeze * (0.08 * Math.sin(t * 0.9 + x * 0.013) + 0.035 * Math.sin(t * 2.1 + x * 0.05))
        const dx = x + Math.sin(k.a) * len * 0.6 - pointer.x
        const ad = Math.abs(dx)
        if (ad < 46 && pointer.y > TOP - len - 24 && pointer.y < TOP + 12) {
          const fall = 1 - ad / 46
          target += (dx < 0 ? -0.65 : 0.65) * fall + clamp(pointer.vx, -900, 900) * 0.0007 * fall
        }
        // the cursor passed this stalk since the last frame: knock it along
        if (x >= lo && x < hi && pointer.y > TOP - len - 24 && pointer.y < TOP + 12) k.av += clamp(pointer.x - qx, -70, 70) * 0.045
        k.av += ((target - k.a) * 46 - k.av * 5.5) * dt
        k.a = clamp(k.a + k.av * dt, -1.1, 1.1)
        if (Math.abs(k.av) > 0.01 || Math.abs(k.a - k.rest) > 0.004) busy = true
        k.cool -= dt
        if (k.cool <= 0 && speed > 160 && Math.hypot(clamp(k.tx, lo, hi) - k.tx, pointer.y - k.ty) < 20) {
          k.cool = 0.5
          // fewer each as the air fills, so a long brush sheds from end to end
          if (Math.random() < 1 - s.seeds.length / 56) shed(k, pointer.vx * 0.12)
          if (s.seeds.length < 12) shed(k, pointer.vx * 0.06)
        }
      }
      k.tx = x + Math.sin(k.a) * len
      k.ty = TOP - Math.cos(k.a) * len
      ctx.moveTo(x, TOP)
      ctx.quadraticCurveTo(x, TOP - len * 0.5, k.tx, k.ty)
      // a short blade at the foot of each stalk
      const bx = x + (i % 2 ? 4 : -4)
      ctx.moveTo(bx, TOP)
      ctx.quadraticCurveTo(bx, TOP - len * 0.22, bx + (k.a * 0.7 + (i % 2 ? 0.45 : -0.45)) * len * 0.4, TOP - len * 0.36)
    }
    ctx.strokeStyle = stemColor
    ctx.lineWidth = 1.4
    ctx.stroke()

    /* plumes: short strands fanning off the top third of each stem */
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const k = s.stalks[i]
      const x = SIDE + span * k.u
      const len = tall * k.h
      const cy = TOP - len * 0.5
      let dx = k.tx - x
      let dy = k.ty - cy
      const d = Math.hypot(dx, dy) || 1
      dx /= d
      dy /= d
      for (let j = 0; j < 6; j++) {
        const u = 0.66 + j * 0.068
        const v = 1 - u
        const px = v * v * x + 2 * u * v * x + u * u * k.tx
        const py = v * v * TOP + 2 * u * v * cy + u * u * k.ty
        const side = j === 5 ? 0 : j % 2 ? 0.34 : -0.34
        const sl = (13 - j * 1.3) * (0.7 + k.h * 0.3)
        ctx.moveTo(px, py)
        ctx.lineTo(px + (dx * 0.9 - dy * side) * sl, py + (dy * 0.9 + dx * side) * sl)
      }
    }
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.2
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.globalAlpha = 0.9
    ctx.lineWidth = 1.8
    ctx.stroke()
    ctx.globalAlpha = 1
    if (reduced) return false

    /* now and then the breeze carries a seed off by itself */
    s.drift += dt * breeze * 0.45
    if (s.drift > 1) {
      s.drift = 0
      shed(s.stalks[(Math.random() * n) | 0], rand(-10, 10))
    }

    ctx.fillStyle = color
    ctx.lineWidth = 0.8
    for (let i = s.seeds.length - 1; i >= 0; i--) {
      const m = s.seeds[i]
      m.life -= dt
      if (m.life <= 0 || m.y < -8) {
        s.seeds[i] = s.seeds[s.seeds.length - 1]
        s.seeds.pop()
        continue
      }
      m.vx += (Math.sin(t * 0.7 + m.phase) * 16 * breeze - m.vx * 1.4) * dt
      m.vy += (-13 - m.vy) * dt * 1.3
      m.x += m.vx * dt
      m.y += m.vy * dt
      ctx.globalAlpha = clamp(Math.min(m.life, m.y / 20), 0, 1) * 0.9
      ctx.beginPath()
      ctx.moveTo(m.x - 3, m.y - 4)
      ctx.lineTo(m.x, m.y)
      ctx.lineTo(m.x + 3, m.y - 4)
      ctx.moveTo(m.x, m.y)
      ctx.lineTo(m.x, m.y - 5)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(m.x, m.y + 0.5, 1, 0, 7)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return busy || breeze > 0 || s.seeds.length > 0
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
