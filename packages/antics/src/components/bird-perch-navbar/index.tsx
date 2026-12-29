import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface BirdPerchNavbarProps extends AnticProps {
  /** The navbar or card whose top edge the birds perch on. */
  children: ReactNode
  /** How many birds. Default 3, at most 8. */
  count?: number
  /** Feather colours, used in turn. */
  colors?: string[]
  /** Belly colour. Default a warm cream. */
  belly?: string
  /** Crumb colour. Default a bread yellow; go darker on light pages. */
  crumb?: string
  /** Cursor speed, in px/s, that startles a nearby bird. Default 650. */
  scare?: number
  /** Scale of the birds. Default 1. */
  size?: number
  /** Room above the element for flying and for dropping crumbs, in px. Default 76. */
  headroom?: number
  className?: string
  style?: CSSProperties
}

interface Bird {
  x: number
  y: number
  /** Start and end of the hop or flight it is on. */
  x0: number
  y0: number
  tx: number
  vx: number
  vy: number
  dir: number
  /** 0 perched, 1 hopping, 2 fleeing, 3 away, 4 flying in. */
  st: number
  tm: number
  k: number
  /** Pecks left to do; the pose is driven by its fraction. */
  pk: number
}
interface Crumb {
  x: number
  y: number
  vy: number
  /** Counts down once a bird has started on it. */
  eat: number
}

const MAX = 8
const MAX_CRUMBS = 12
const SIDE = 16
const COLORS = ['#c98b5a', '#7fb0d8', '#d9785a', '#a9b86e']

/**
 * Small birds perch on the top edge of whatever you wrap, hop about and
 * peck. A fast cursor sends them flying; click above the edge to drop
 * crumbs and they come back to eat.
 */
export function BirdPerchNavbar({
  children,
  count = 3,
  colors = COLORS,
  belly = '#f4ead8',
  crumb = '#ecd9a6',
  scare = 650,
  size = 1,
  headroom = 76,
  className,
  style,
  ...schedule
}: BirdPerchNavbarProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ birds: [] as Bird[], crumbs: [] as Crumb[], wasDown: false, span: 0 }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 2 || h < 2) return
    const { birds, crumbs } = s
    const g = headroom
    const lo = SIDE + 8
    const hi = Math.max(lo, w - SIDE - 8)
    const n = clamp(count | 0, 1, MAX)
    while (birds.length < n) {
      const i = birds.length
      birds.push({ x: lo + ((hi - lo) * (i + 0.5 + rand(-0.3, 0.3))) / n, y: g, x0: 0, y0: 0, tx: 0, vx: 0, vy: 0, dir: i & 1 ? 1 : -1, st: 0, tm: rand(0.4, 2.5), k: 0, pk: 0 })
    }
    birds.length = n
    // a new width: everyone keeps their share of the edge
    const span = hi - lo
    if (s.span !== span) {
      const move = (x: number) => (s.span ? lo + ((x - lo) * span) / s.span : x)
      for (const b of birds) {
        b.x = move(b.x)
        b.x0 = move(b.x0)
        b.tx = move(b.tx)
      }
      for (const c of crumbs) c.x = move(c.x)
      s.span = span
    }
    const reach = 17 * size // how far ahead of its feet the beak touches down
    /** Is there another bird perched where this one wants to stand? */
    const taken = (b: Bird, x: number) => birds.some((o) => o !== b && o.st !== 2 && o.st !== 3 && Math.abs((o.st ? o.tx : o.x) - x) < 22 * size)
    const px = pointer.x
    const py = pointer.y
    const list = colors.length ? colors : COLORS

    ctx.clearRect(0, 0, w, h)
    if (!reduced) {
      /* a click in the air above the edge scatters a few crumbs */
      if (pointer.down && !s.wasDown && pointer.inside && py < g + 2) {
        for (let i = 0; i < 3; i++) {
          crumbs.push({ x: clamp(px + rand(-9, 9), lo + 10, hi - 10), y: py, vy: 0, eat: 0 })
          if (crumbs.length > MAX_CRUMBS) crumbs.shift()
        }
      }
      ctx.fillStyle = crumb
      ctx.beginPath()
      for (let i = crumbs.length - 1; i >= 0; i--) {
        const c = crumbs[i]
        if (c.eat && (c.eat -= dt) <= 0) {
          crumbs.splice(i, 1)
          continue
        }
        if (c.y < g - 1) {
          c.vy += 900 * dt
          c.y = Math.min(g - 1, c.y + c.vy * dt)
        }
        ctx.moveTo(c.x + 1.4 * size, c.y)
        ctx.arc(c.x, c.y, 1.4 * size, 0, TAU)
      }
      ctx.fill()
    }
    s.wasDown = pointer.down
    const fast = Math.hypot(pointer.vx, pointer.vy) > scare

    for (let i = 0; i < n; i++) {
      const b = birds[i]
      if (!reduced) {
        if (b.st < 2 && fast && Math.hypot(b.x - px, b.y - 8 - py) < 64) {
          // startled: up and away from the cursor
          b.st = 2
          b.dir = b.x >= px ? 1 : -1
          b.vx = b.dir * rand(80, 170)
          b.vy = -rand(150, 230)
          b.pk = 0
        }
        if (b.st === 0) {
          b.x = clamp(b.x, lo, hi)
          b.y = g
          b.pk = Math.max(0, b.pk - dt * 5)
          b.tm -= dt
          if (b.tm <= 0) {
            b.tm = rand(0.5, 2.2)
            // nearest crumb that has landed and is not already taken
            let c: Crumb | null = null
            for (const o of crumbs) if (!o.eat && o.y >= g - 1.5 && (!c || Math.abs(o.x - b.x) < Math.abs(c.x - b.x))) c = o
            let step = 0
            const r = Math.random()
            if (c) {
              // stand a beak's reach short of it, on whichever side there is room
              let side = c.x < b.x ? -1 : 1
              const foot = c.x - side * reach
              if (foot < lo || foot > hi) side = -side
              const go = c.x - side * reach - b.x
              if (Math.abs(go) < 3) {
                b.dir = side
                b.pk = 2
                c.eat = 0.3
                b.tm = 0.6
              } else {
                step = clamp(go, -24, 24)
                b.tm = 0.06
              }
            } else if (r < 0.4) step = clamp(b.x + rand(8, 22) * (Math.random() < 0.5 ? 1 : -1), lo, hi) - b.x
            else if (r < 0.6) b.dir = -b.dir
            else if (r < 0.8) b.pk = 2
            // or the other side of the crumb, if a bird is in the way on this one
            if (c && step && taken(b, b.x + step)) {
              const foot = c.x + (c.x - b.x - step > 0 ? reach : -reach)
              if (foot >= lo && foot <= hi) step = clamp(foot - b.x, -24, 24)
            }
            // wait for a bird in the way to move on, though not for ever
            if (step && taken(b, b.x + step) && Math.random() < 0.98) {
              step = 0
              b.tm = rand(0.15, 0.4)
            }
            if (step) {
              if (Math.abs(step) > 6) b.dir = Math.sign(step)
              b.st = 1
              b.k = 0
              b.x0 = b.x
              b.tx = b.x + step
            }
          }
        } else if (b.st === 1) {
          b.k += dt / 0.2
          b.x = lerp(b.x0, b.tx, Math.min(1, b.k))
          b.y = g - Math.sin(Math.min(1, b.k) * Math.PI) * 5 * size
          if (b.k >= 1) b.st = 0
        } else if (b.st === 2) {
          b.x += b.vx * dt
          b.y += b.vy * dt
          b.vy -= 120 * dt
          if (b.y < -16 || b.x < -16 || b.x > w + 16) {
            b.st = 3
            b.tm = rand(2.5, 5)
          }
        } else if (b.st === 3) {
          // crumbs on the ledge bring it back sooner
          b.tm -= dt * (crumbs.length ? 4 : 1)
          if (b.tm <= 0) {
            b.st = 4
            b.k = 0
            for (let j = 0; j < 8; j++) {
              b.tx = clamp(crumbs.length ? crumbs[0].x + rand(-26, 26) * (1 + j) : rand(lo, hi), lo, hi)
              if (!taken(b, b.tx)) break
            }
            b.x0 = clamp(b.tx + rand(-140, 140), 0, w)
            b.y0 = -14
            b.dir = b.tx >= b.x0 ? 1 : -1
          }
        } else {
          b.k += dt / 0.9
          const k = Math.min(1, b.k)
          b.x = lerp(b.x0, b.tx, k)
          b.y = lerp(b.y0, g, 1 - (1 - k) * (1 - k))
          if (b.k >= 1) {
            b.st = 0
            b.tm = rand(0.2, 0.8)
          }
        }
        if (b.st === 3) continue
      }

      /* the bird, drawn facing right with its feet at the origin */
      const fly = b.st > 1
      const col = list[i % list.length]
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.scale(b.dir * size, size)
      ctx.rotate(fly ? -0.25 : Math.abs(Math.sin(b.pk * Math.PI)) * 0.75)
      if (!fly) {
        ctx.strokeStyle = '#8a6f55'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(-1.5, 0)
        ctx.lineTo(-1.5, -3.5)
        ctx.moveTo(1.5, 0)
        ctx.lineTo(1.5, -3.5)
        ctx.stroke()
      }
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(-4, -9.5)
      ctx.lineTo(-12, -11.5)
      ctx.lineTo(-11, -7.5)
      ctx.lineTo(-4, -5.5)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(0, -7.5, 6.5, 5, -0.25, 0, TAU)
      ctx.arc(5, -12.5, 3.7, 0, TAU)
      ctx.fill()
      ctx.fillStyle = belly
      ctx.beginPath()
      ctx.ellipse(1.8, -6.3, 4, 3, -0.25, 0, TAU)
      ctx.fill()
      // folded wing as a shadow on the body; in flight a beating wing in the feather colour
      ctx.fillStyle = fly ? col : 'rgba(0,0,0,.26)'
      ctx.beginPath()
      if (fly) {
        const f = Math.sin(t * 38 + i)
        ctx.moveTo(3, -9)
        ctx.quadraticCurveTo(0, -9 - 13 * f, -7, -9 - 11 * f)
        ctx.lineTo(-3, -7.5)
      } else ctx.ellipse(-1.5, -8.2, 4.2, 2.6, 0.35, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#f2b13c'
      ctx.beginPath()
      ctx.moveTo(8.2, -13.6)
      ctx.lineTo(11.8, -12.3)
      ctx.lineTo(8.2, -11.2)
      ctx.fill()
      ctx.fillStyle = '#16181d'
      ctx.beginPath()
      ctx.arc(6.2, -13.3, 0.85, 0, TAU)
      ctx.fill()
      ctx.restore()
    }

    return !reduced
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[headroom, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
