import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FishSchoolBoidsProps extends AnticProps {
  /** The area the school swims in. */
  children: ReactNode
  /** How many fish, at most 40. Default 18. */
  count?: number
  /** Length of a fish in px. Default 34. */
  size?: number
  /** Fish colours, used in turn. */
  colors?: string[]
  /** Colour of the food. Default `"#ffb84d"`. */
  foodColor?: string
  /** Swimming speed, 1 is normal. Default 1. */
  speed?: number
  /** Things inside the area that the fish swim round and food lands on. Default `"button, input, [data-reef]"`. */
  avoid?: string
  /** Called each time a fish eats something. */
  onEat?: () => void
  className?: string
  style?: CSSProperties
}

interface Fish { x: number; y: number; vx: number; vy: number; a: number; roll: number; flip: number; wag: number; fat: number; gulp: number; k: number }
interface Bit { x: number; y: number; vy: number; r: number; age: number }
interface Box { l: number; t: number; r: number; b: number }

const { abs, atan2, cos, hypot, max, min, sin } = Math
const MAX_FOOD = 48
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A school of fish swims around the things in a page area. It bursts apart
 * when the cursor rushes at it. Press on open water to pour food: the whole
 * school races for it, and every fish gets rounder with each mouthful.
 */
export function FishSchoolBoids({
  children,
  count = 18,
  size = 34,
  colors = ['#ff8a4c', '#ffd15c', '#5cc8ff', '#ff7fa8'],
  foodColor = '#ffb84d',
  speed = 1,
  avoid = 'button, input, [data-reef]',
  onEat,
  className,
  style,
  ...schedule
}: FishSchoolBoidsProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    fish: [] as Fish[],
    food: [] as Bit[],
    bubbles: [] as Bit[],
    boxes: [] as Box[],
    look: 0,
    pour: 0,
    was: false,
    feeding: false,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    s.look -= dt
    if (s.look <= 0 && host.current) {
      s.look = 0.4
      const o = host.current.getBoundingClientRect()
      try {
        s.boxes = [...host.current.querySelectorAll(avoid)].map((e) => {
          const r = e.getBoundingClientRect()
          return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }
        })
      } catch {
        s.boxes = [] // not a valid selector
      }
    }
    const inside = (x: number, y: number, m: number) => s.boxes.find((b) => x > b.l - m && x < b.r + m && y > b.t - m && y < b.b + m)

    const n = clamp(Math.round(count), 0, 40)
    while (s.fish.length > n) s.fish.pop()
    for (let tries = 0; s.fish.length < n && tries < 400; tries++) {
      const x = rand(size, w - size)
      const y = rand(size, h - size)
      if (inside(x, y, size * 0.6) && tries < 300) continue
      const a = rand(-0.4, 0.4)
      s.fish.push({ x, y, vx: cos(a) * 60, vy: sin(a) * 60, a, roll: 1, flip: 1, wag: rand(0, 9), fat: 0, gulp: 0, k: rand(0.8, 1.15) })
    }

    /* press on open water to pour food */
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    if (pressed) s.feeding = pointer.inside && !inside(px, py, 0)
    if (!pointer.down) s.feeding = false
    if (s.feeding) {
      s.pour = pressed ? 5 : s.pour + dt * 16
      while (s.pour >= 1 && s.food.length < MAX_FOOD) {
        s.pour--
        s.food.push({ x: px + rand(-12, 12), y: py + rand(-6, 6), vy: rand(10, 40), r: rand(2.2, 3.6), age: rand(0, 6) })
      }
    }
    const rush = pointer.inside && hypot(pointer.vx, pointer.vy) > 700

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'

    for (const p of s.food) {
      p.age += dt
      const y = p.y + p.vy * dt
      p.vy = lerp(p.vy, 30, min(1, dt * 4))
      const rest = y > h - p.r - 2 || inside(p.x, y + p.r, 0)
      if (!rest && !reduced) {
        p.y = y
        p.x = clamp(p.x + sin(p.age * 3) * 10 * dt, 4, w - 4)
      }
      ctx.fillStyle = foodColor
      ell(ctx, p.x, p.y, p.r, p.r * 0.85)
      ctx.fillStyle = 'rgba(255,255,255,.5)'
      ell(ctx, p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, p.r * 0.3)
    }

    const cruise = 62 * speed
    for (const f of s.fish) {
      if (reduced) {
        // no swimming: whoever is nearest simply eats
        const p = s.food.pop()
        if (p) {
          s.fish.reduce((a, b) => (hypot(a.x - p.x, a.y - p.y) < hypot(b.x - p.x, b.y - p.y) ? a : b)).fat += 0.25
          onEat?.()
        }
        f.fat = min(1, f.fat)
        continue
      }
      let ax = 0
      let ay = 0
      let top = cruise * f.k
      /* the school: keep apart, line up, stay together */
      let cx = 0, cy = 0, mx = 0, my = 0, seen = 0
      for (const o of s.fish) {
        const dx = o.x - f.x
        const dy = o.y - f.y
        const d = hypot(dx, dy)
        if (o === f || d > size * 4) continue
        seen++
        cx += dx
        cy += dy
        mx += o.vx
        my += o.vy
        const gap = size * (0.95 + f.fat * 0.3)
        if (d < gap) {
          ax -= (dx / (d + 1)) * (gap - d) * 16
          ay -= (dy / (d + 1)) * (gap - d) * 22
        }
      }
      if (seen) {
        ax += (cx / seen) * 0.8 + (mx / seen - f.vx) * 1.1
        ay += (cy / seen) * 0.8 + (my / seen - f.vy) * 1.1
      }
      ax += cos(t * 0.31 + f.k) * 26
      ay += sin(t * 0.47 + f.k * 2) * 16 - f.vy * 0.5

      /* food first */
      let near: Bit | undefined
      let best = 1e9
      for (const p of s.food) {
        const d = hypot(p.x - f.x, p.y - f.y)
        if (d < best) {
          best = d
          near = p
        }
      }
      if (near) {
        const mouth = size * 0.42
        const dx = near.x - f.x - cos(f.a) * mouth
        const dy = near.y - f.y - sin(f.a) * mouth
        const d = hypot(dx, dy) || 1
        ax = ax * 0.35 + (dx / d) * 900
        ay = ay * 0.35 + (dy / d) * 900
        top *= 3.2 - f.fat
        if (d < size * 0.3) {
          s.food.splice(s.food.indexOf(near), 1)
          f.fat = min(1, f.fat + 0.16)
          f.gulp = 1
          if (s.bubbles.length < 30) s.bubbles.push({ x: near.x, y: near.y, vy: -rand(30, 60), r: rand(1.5, 3.5), age: 0 })
          onEat?.()
        }
      }

      /* a rushing cursor scatters them, a gentle one makes them curious */
      const dx = f.x - px
      const dy = f.y - py
      const d = hypot(dx, dy) || 1
      if (rush && d < 150) {
        f.vx += (dx / d) * 2600 * dt + rand(-20, 20)
        f.vy += (dy / d) * 2600 * dt + rand(-20, 20)
        top *= 5
      } else if (pointer.inside && !near) {
        const pull = d < size * 2 ? -260 : d < 260 ? 60 : 0
        ax -= (dx / d) * pull
        ay -= (dy / d) * pull
      }

      /* turn away from the sides and from anything in the way */
      const edge = size * 1.1
      if (f.x < edge) ax += (edge - f.x) * 22
      if (f.x > w - edge) ax -= (f.x - w + edge) * 22
      if (f.y < edge * 0.7) ay += (edge * 0.7 - f.y) * 22
      if (f.y > h - edge * 0.7) ay -= (f.y - h + edge * 0.7) * 22
      const m = size * 0.62
      for (const b of s.boxes) {
        const L = f.x - (b.l - m), T = f.y - (b.t - m), Rr = b.r + m - f.x, B = b.b + m - f.y
        const ahead = 0.45
        const nx = f.x + f.vx * ahead
        const ny = f.y + f.vy * ahead
        if (nx > b.l - m && nx < b.r + m && ny > b.t - m && ny < b.b + m) {
          // pick the way round it that is closest to the way it is going
          if (T < 0 || B < 0) {
            ay += (T < 0 ? -1 : 1) * 420
            ax += (f.vx < 0 ? -1 : 1) * 160
          } else {
            ax += (L < 0 ? -1 : 1) * 420
            ay += (f.vy < 0 ? -1 : 1) * 160
          }
        }
        const e = min(L, T, Rr, B)
        if (e > 0) {
          // never over it: slide along its side
          if (e === L) f.x -= e
          else if (e === Rr) f.x += e
          else if (e === T) f.y -= e
          else f.y += e
          if (e === L || e === Rr) f.vx *= -0.2
          else f.vy *= -0.2
        }
      }

      f.vx += ax * dt
      f.vy += ay * dt
      const v = hypot(f.vx, f.vy) || 1
      const want = clamp(v, cruise * 0.55, top)
      const g = lerp(1, want / v, min(1, dt * (want < v ? 5 : 8)))
      f.vx *= g
      f.vy *= g
      f.x = clamp(f.x + f.vx * dt, size * 0.5, w - size * 0.5)
      f.y = clamp(f.y + f.vy * dt, size * 0.4, h - size * 0.4)
      const turn = atan2(f.vy, f.vx) - f.a
      f.a += atan2(sin(turn), cos(turn)) * min(1, dt * 9)
      f.wag += dt * (5 + v * 0.13)
      const across = cos(f.a)
      if (abs(across) > 0.35) f.flip = across < 0 ? -1 : 1
      f.roll = lerp(f.roll, f.flip, min(1, dt * 14))
      f.fat = max(0, f.fat - dt * 0.03)
      f.gulp = max(0, f.gulp - dt * 5)
    }
    s.fish.forEach((f, i) => fish(ctx, f, size * f.k, colors[i % colors.length] ?? '#ff8a4c', i))

    ctx.lineWidth = 1.2
    s.bubbles = s.bubbles.filter((b) => {
      b.age += dt
      b.y += b.vy * dt
      ctx.strokeStyle = `rgba(190,230,255,${max(0, 0.9 - b.age * 0.6)})`
      ctx.beginPath()
      ctx.arc(b.x + sin(b.age * 6) * 2, b.y, b.r, 0, TAU)
      ctx.stroke()
      return b.age < 1.5 && b.y > 4
    })
    if (reduced) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)
  return (
    <AnticHost canvasRef={ref} hostRef={host} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fill()
}

/** One fish, nose along +x, drawn one unit long. */
function fish(ctx: CanvasRenderingContext2D, f: Fish, size: number, color: string, i: number) {
  const wag = sin(f.wag) * 0.16
  const deep = 0.23 + f.fat * 0.2 + (i % 3) * 0.02
  ctx.save()
  ctx.translate(f.x, f.y)
  ctx.rotate(f.a)
  ctx.scale(size, size * (abs(f.roll) < 0.4 ? 0.4 : f.roll))
  ctx.fillStyle = mix(color, '#fff', 30)
  /* tail */
  ctx.beginPath()
  ctx.moveTo(-0.3, 0)
  ctx.quadraticCurveTo(-0.45, wag * 0.5, -0.68, -0.23 + wag)
  ctx.quadraticCurveTo(-0.55, wag, -0.66, 0.23 + wag)
  ctx.quadraticCurveTo(-0.45, wag * 0.5, -0.3, 0)
  /* fins */
  ctx.moveTo(0.15, -deep * 0.8)
  ctx.quadraticCurveTo(-0.08, -deep - 0.19, -0.3, -deep * 0.75 - 0.06)
  ctx.lineTo(-0.2, -deep * 0.3)
  ctx.moveTo(0.02, deep * 0.8)
  ctx.quadraticCurveTo(-0.12, deep + 0.14, -0.24, deep * 0.7 + 0.05)
  ctx.lineTo(-0.15, deep * 0.3)
  ctx.fill()
  /* body */
  const g = ctx.createLinearGradient(0, -deep, 0, deep)
  g.addColorStop(0, mix(color, '#301040', 25))
  g.addColorStop(0.45, color)
  g.addColorStop(1, mix(color, '#fff', 70))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(0.46, 0.02)
  ctx.bezierCurveTo(0.35, -deep * 1.35, -0.15, -deep * 1.35, -0.38, -0.03 + wag * 0.3)
  ctx.bezierCurveTo(-0.15, deep * 1.35, 0.35, deep * 1.35, 0.46, 0.02)
  ctx.fill()
  /* markings */
  if (i % 2) {
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = 'rgba(255,255,255,.75)'
    ctx.lineWidth = 0.07
    ctx.beginPath()
    for (const x of [0.13, -0.12]) {
      ctx.moveTo(x, -0.6)
      ctx.quadraticCurveTo(x - 0.08, 0, x, 0.6)
    }
    ctx.stroke()
    ctx.restore()
  }
  /* mouth opens for a bite */
  ctx.fillStyle = '#5b1f2c'
  if (f.gulp > 0) ell(ctx, 0.43, 0.04, 0.05, 0.07 * f.gulp)
  ctx.fillStyle = '#fff'
  ell(ctx, 0.27, -0.05, 0.085, 0.085)
  ctx.fillStyle = '#14121c'
  ell(ctx, 0.29, -0.05, 0.052, 0.052)
  ctx.restore()
}
