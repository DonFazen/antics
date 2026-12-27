import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface HailBounceClatterProps extends AnticProps {
  /** The element the hail lands on. */
  children?: ReactNode
  /** Stones per second. Default 10. */
  rate?: number
  /** Biggest stone radius in px. Default 13. */
  size?: number
  /** How bouncy the stones are, 0 to 0.85. Default 0.6. */
  bounce?: number
  /** Seconds a stone lasts before it has melted. Default 12. */
  melt?: number
  /** Most stones at once. Default 70. */
  maxStones?: number
  /** Ice colour. Default `"#dff1ff"`. */
  color?: string
  className?: string
  style?: CSSProperties
}

interface Stone {
  x: number
  y: number
  vx: number
  vy: number
  /** Full radius; it shrinks as it melts. */
  r: number
  age: number
  a: number
  va: number
}
interface Chip {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

const { min, max, abs, hypot } = Math
const TOP = 230
const SIDE = 60
const BELOW = 90
const Q = 1 / 240

/**
 * Hailstones clatter onto the top of your element, bounce high, pile up and
 * melt. Bat them out of the air with the cursor, or thump the element and
 * everything on it leaps.
 */
export function HailBounceClatter({
  children,
  rate = 10,
  size = 13,
  bounce = 0.6,
  melt = 12,
  maxStones = 70,
  color = '#dff1ff',
  className,
  style,
  ...schedule
}: HailBounceClatterProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    stones: [] as Stone[],
    chips: [] as Chip[],
    w: 0,
    spawn: 0,
    left: 0,
    was: false,
    lx: -1e4,
    ly: 0,
    thump: 0,
    ice: null as HTMLCanvasElement | null,
    tint: '',
  }).current

  const drop = (x: number, y: number): Stone => ({ x, y, vx: rand(-70, 70), vy: rand(250, 480), r: size * rand(0.5, 1), age: 0, a: rand(0, 6), va: rand(-6, 6) })
  const shards = (x: number, y: number, n: number, power: number) => {
    while (n-- > 0 && s.chips.length < 80) s.chips.push({ x, y, vx: rand(-1, 1) * power, vy: -rand(0.2, 1) * power, r: rand(0.8, 2.4) })
  }

  const draw = ({ ctx, w, h, dt, pointer: p, reduced, readColor }: Frame) => {
    const right = w - SIDE
    if (right <= SIDE) return false
    const tint = readColor(color)
    if (s.tint !== tint || !s.ice) {
      s.tint = tint
      s.ice = stone(tint)
    }
    if (s.w !== w) {
      s.w = w
      // a scattering is already lying there
      s.stones = Array.from({ length: 9 }, () => ({ ...drop(rand(SIDE + 14, right - 14), TOP - size), vx: 0, vy: 0, age: rand(0, melt * 0.4) }))
    }
    const radius = (b: Stone) => b.r * clamp((melt - b.age) / (melt * 0.45), 0, 1) ** 0.5
    s.stones.length = min(s.stones.length, maxStones)

    /* thump: a press on the element, or anywhere just above it */
    if (p.down && !s.was && p.x > SIDE && p.x < right && p.y > TOP - 40 && p.y < h - BELOW) {
      s.thump = 1
      for (const b of s.stones) {
        if (b.y < TOP - size * 6 || b.y > TOP) continue
        const near = Math.exp(-(((b.x - p.x) / 170) ** 2))
        b.vy = -(330 + near * 560) * rand(0.75, 1.1)
        b.vx += clamp((b.x - p.x) * 2.4, -260, 260) * near + rand(-60, 60)
        b.va = rand(-14, 14)
      }
      if (reduced) s.stones.length = 0
    }
    s.was = p.down

    /* the cursor is a bat: test its whole path since the last frame */
    const mx = p.x - s.lx
    const my = p.y - s.ly
    const moved = hypot(mx, my)
    if (!reduced && p.inside && moved > 2 && moved < 700) {
      for (const b of s.stones) {
        const u = clamp(((b.x - s.lx) * mx + (b.y - s.ly) * my) / (moved * moved), 0, 1)
        const dx = b.x - s.lx - mx * u
        const dy = b.y - s.ly - my * u
        if (hypot(dx, dy) > radius(b) + 13 || (b.vx * p.vx + b.vy * p.vy) / (hypot(p.vx, p.vy) + 1) > 500) continue
        b.vx = clamp(p.vx * 0.85 + dx * 9, -1100, 1100)
        b.vy = clamp(p.vy * 0.85 + dy * 9 - 90, -1000, 700)
        b.va = p.vx * 0.02
        if (hypot(p.vx, p.vy) > 700) shards(b.x, b.y, 3, 160)
      }
    }
    s.lx = p.x
    s.ly = p.y

    if (!reduced) {
      s.spawn += dt * rate
      while (s.spawn > 1) {
        s.spawn--
        if (s.stones.length < maxStones) s.stones.push(drop(rand(SIDE, right), -14))
      }
      s.left = min(s.left + dt, 0.05)
      for (; s.left >= Q; s.left -= Q) {
        for (const b of s.stones) {
          b.vy += 1700 * Q
          b.x += b.vx * Q
          b.y += b.vy * Q
          b.a += b.va * Q
          const r = radius(b)
          const nx = clamp(b.x, SIDE, right)
          if (b.y < TOP && b.y + r > TOP && b.x === nx) {
            if (b.vy > 420) shards(b.x, TOP - 1, 2, b.vy * 0.28)
            b.y = TOP - r
            b.vy = b.vy > 90 ? -b.vy * bounce * rand(0.75, 1.1) : 0
            b.vx = b.vx * 0.985 + (b.vy ? rand(-26, 26) : 0)
            b.va = b.vx / max(r, 3)
          } else if (b.y < TOP + 60 && hypot(b.x - nx, max(0, TOP - b.y)) < r) {
            // against the corner or the side: pushed clear, never through
            const dx = b.x - nx || (b.x < w / 2 ? -0.01 : 0.01)
            const dy = min(0, b.y - TOP)
            const d = hypot(dx, dy) || 1
            b.x = nx + (dx / d) * r
            b.y = min(TOP, b.y - dy) + (dy / d) * r + max(0, b.y - TOP)
            b.vx += (dx / d) * 40
          }
        }
        const all = s.stones
        for (let i = 0; i < all.length; i++) {
          const a = all[i]
          const ra = radius(a)
          for (let j = i + 1; j < all.length; j++) {
            const b = all[j]
            const reach = ra + radius(b)
            const dx = b.x - a.x
            const dy = b.y - a.y
            if (abs(dx) > reach || abs(dy) > reach) continue
            const d = hypot(dx, dy) || 0.01
            if (d >= reach) continue
            const nx = dx / d
            const ny = dy / d
            const lap = (reach - d) * 0.4
            a.x -= nx * lap
            a.y -= ny * lap
            b.x += nx * lap
            b.y += ny * lap
            const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
            if (v <= 0) continue
            const k = v * (v > 80 ? 0.5 + bounce * 0.4 : 0.5)
            a.vx -= nx * k
            a.vy -= ny * k
            b.vx += nx * k
            b.vy += ny * k
          }
        }
      }
      s.stones = s.stones.filter((b) => (b.age += dt) < melt && b.y < h + 20)
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    for (const b of s.stones) {
      const r = radius(b)
      if (b.y > TOP - 30 && b.y < TOP && b.x > SIDE && b.x < right) {
        // the wet patch it stands in
        ctx.fillStyle = `rgba(150,205,255,${0.16 + 0.3 * clamp(b.age / melt, 0, 1)})`
        ctx.beginPath()
        ctx.ellipse(b.x, TOP, b.r * (0.6 + b.age / melt), 1.8, 0, 0, 7)
        ctx.fill()
      }
      ctx.save()
      ctx.globalAlpha = clamp((h - b.y) / 60, 0, 1)
      ctx.translate(b.x, b.y)
      const fast = b.vy > 500 ? min(0.5, (b.vy - 500) / 1200) : 0
      ctx.scale(1 - fast * 0.3, 1 + fast)
      ctx.rotate(b.a)
      ctx.drawImage(s.ice, -r * 1.08, -r * 1.08, r * 2.16, r * 2.16)
      ctx.restore()
    }
    ctx.fillStyle = color
    s.chips = s.chips.filter((c) => {
      if (reduced) return false
      c.vy += 1400 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      ctx.fillRect(c.x, c.y, c.r, c.r)
      return c.y < (c.x > SIDE && c.x < right ? TOP : h)
    })
    if (s.thump > 0.02 && !reduced) {
      ctx.strokeStyle = `rgba(200,230,255,${s.thump * 0.8})`
      ctx.lineWidth = 1 + s.thump * 3
      ctx.beginPath()
      ctx.moveTo(SIDE + 8, TOP)
      ctx.lineTo(right - 8, TOP)
      ctx.stroke()
      s.thump *= Math.exp(-dt * 9)
    }
    return !reduced && (rate > 0 || s.stones.length + s.chips.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)
  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** A lump of ice with a cloudy core, drawn once and reused. */
function stone(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 80
  const x = c.getContext('2d')!
  x.translate(40, 40)
  x.beginPath()
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const r = 35 + [0, 2, -1.5, 1, -2, 1.5][i % 6]
    x.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  x.lineJoin = 'round'
  x.fillStyle = color
  x.fill()
  const g = x.createRadialGradient(-12, -13, 2, 0, 0, 38)
  g.addColorStop(0, 'rgba(255,255,255,.95)')
  g.addColorStop(0.4, 'rgba(255,255,255,.05)')
  g.addColorStop(0.75, 'rgba(50,110,190,.38)')
  g.addColorStop(1, 'rgba(20,55,125,.75)')
  x.fillStyle = g
  x.fill()
  x.strokeStyle = 'rgba(255,255,255,.65)'
  x.lineWidth = 2.5
  for (const r of [13, 22]) {
    x.beginPath()
    x.arc(3, 3, r, r, r + 4.4)
    x.stroke()
  }
  x.fillStyle = '#fff'
  x.beginPath()
  x.ellipse(-14, -17, 7, 4, -0.7, 0, 7)
  x.fill()
  return c
}
