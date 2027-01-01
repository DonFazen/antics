import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface DandelionBlowSeedsProps extends AnticProps {
  /** The card they grow on. */
  children?: ReactNode
  /** Height of a full-grown dandelion in px. Default 104. */
  height?: number
  /** Seeds in one clock. Default 54. */
  seeds?: number
  /** Most dandelions at once. Default 6. */
  maxPlants?: number
  /** How fast new ones grow, 0.3 to 4. Default 1. */
  growth?: number
  /** Colour of the flower before it turns to seed. Default `"#ffc928"`. */
  flower?: string
  /** Colour of the seeds. Default `"#f4f7ff"`. */
  fluff?: string
  /** Colour of the stems and leaves. Default `"#5fa84a"`. */
  stem?: string
  className?: string
  style?: CSSProperties
}

interface Plant {
  x: number
  /** Full height, 0..1 of `height`. */
  tall: number
  /** 0 sprout, 0.5 flower, 1 clock; stays at 1 until it is blown bare. */
  age: number
  /** One flag per seed: still on the head? */
  on: boolean[]
  bare: number
  /** Bend of the stem and its speed. */
  lean: number
  dlean: number
  /** Position of the head, for hit testing. */
  hx: number
  hy: number
}
interface Seed {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  t: number
}

const { min, max, abs, hypot, sin, cos, sqrt, PI } = Math
const TOP = 230
const SIDE = 70
const BELOW = 40
const ease = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

/**
 * Dandelion clocks grow on the top edge of your card. Sweep the cursor past, or
 * click one, and the seeds blow away on the wind. Where a seed lands on the
 * card a new dandelion comes up, flowers, and turns to fluff again.
 */
export function DandelionBlowSeeds({
  children,
  height = 104,
  seeds = 54,
  maxPlants = 6,
  growth = 1,
  flower = '#ffc928',
  fluff = '#f4f7ff',
  stem = '#5fa84a',
  className,
  style,
  ...schedule
}: DandelionBlowSeedsProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ plants: [] as Plant[], air: [] as Seed[], w: 0, was: false, lx: 0, ly: 0 }).current

  const grow = (x: number, age = 0, tall = rand(0.62, 1)): Plant => ({ x, tall, age, on: [], bare: 0, lean: rand(-0.12, 0.12), dlean: 0, hx: 0, hy: 0 })
  const ball = (p: Plant) => height * 0.27 * (0.75 + p.tall * 0.25)
  /** Seeds sit on a sphere: angle and distance from the middle, plus depth. */
  const seat = (i: number) => {
    const z = 1 - (2 * (i + 0.5)) / seeds
    return [i * 2.39996, sqrt(1 - z * z), z]
  }
  const release = (p: Plant, i: number, vx: number, vy: number) => {
    p.on[i] = false
    if (s.air.length > 170) return
    const [a, r] = seat(i)
    const k = ball(p)
    s.air.push({ x: p.hx + cos(a) * r * k, y: p.hy + sin(a) * r * k, vx: vx * rand(0.6, 1.2), vy: vy * rand(0.6, 1.2) - rand(20, 90), a: a + PI / 2, t: rand(0, 9) })
  }
  const find = (x: number, y: number) => s.plants.find((p) => p.age >= 0.9 && hypot(x - p.hx, y - p.hy) < ball(p) + 12)

  const draw = ({ ctx, w, h, dt, t, pointer: p, reduced }: Frame) => {
    const right = w - SIDE
    if (right <= SIDE + 20) return false
    if (s.w !== w) {
      if (!s.w) {
        const span = right - SIDE
        s.plants = [grow(SIDE + span * 0.3, 1, 1), grow(SIDE + span * 0.16, 1, 0.68), grow(SIDE + span * 0.44, 0.55, 0.6)]
      }
      // each keeps its share of the edge, so they stay spread out when the card gets wider
      const k = s.w ? (right - SIDE) / (s.w - SIDE * 2) : 1
      s.w = w
      for (const q of s.plants) q.x = clamp(SIDE + (q.x - SIDE) * k, SIDE + 8, right - 8)
    }
    s.plants.length = min(s.plants.length, maxPlants)

    const press = p.down && !s.was ? find(p.x, p.y) : undefined
    s.was = p.down
    const pace = hypot(p.vx, p.vy)
    const mx = p.x - s.lx
    const my = p.y - s.ly
    const l2 = mx * mx + my * my
    let busy = false
    for (const q of s.plants) {
      while (q.on.length < seeds) q.on.push(true)
      const reach = ball(q)
      if (q.age < 1) {
        q.age = reduced ? 1 : min(1, q.age + dt * 0.13 * growth)
        busy = true
      } else if (press === q) {
        // one good puff from where you clicked
        const dir = q.hx - p.x || 1
        for (let i = 0; i < seeds; i++) if (q.on[i]) release(q, i, clamp(dir * 9, -240, 240) + (dir < 0 ? -110 : 110), rand(-120, 30))
        q.dlean += dir < 0 ? -5 : 5
      } else if (!reduced && p.inside && l2 > 1 && l2 < 4e5) {
        // the cursor's path since the last frame is a breath of wind
        const u = clamp(((q.hx - s.lx) * mx + (q.hy - s.ly) * my) / l2, 0, 1)
        const d = hypot(q.hx - s.lx - mx * u, q.hy - s.ly - my * u)
        if (d < reach + 46) {
          const force = clamp((pace - 260) / 1300, 0, 1) * (1 - max(0, d - reach) / 80)
          const left = force ? q.on.filter(Boolean).length : seeds
          q.dlean += clamp(p.vx * 0.0016, -2.4, 2.4)
          for (let i = 0; i < seeds; i++) if (q.on[i] && (rand() < force * 0.9 || left < seeds * 0.3)) release(q, i, clamp(p.vx * 0.3, -420, 420), clamp(p.vy * 0.2, -260, 90))
        }
      }
      if (q.age >= 1 && !q.on.includes(true)) {
        q.bare += dt
        busy = true
      }
      q.dlean += (-q.lean * 95 - q.dlean * 5) * dt
      q.lean = reduced ? 0 : clamp(q.lean + q.dlean * dt, -0.9, 0.9)
      if (abs(q.lean) + abs(q.dlean) > 0.004) busy = true
    }
    s.lx = p.x
    s.ly = p.y
    // bare stalks wilt; if nothing is left a new one comes up by itself
    s.plants = s.plants.filter((q) => q.bare < 4 && !(reduced && q.bare))
    if (!s.plants.length) s.plants.push(grow(SIDE + (right - SIDE) * rand(0.25, 0.85), 0, 1))

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    for (const q of s.plants) {
      const up = height * q.tall * ease(0, 0.5, q.age) * (1 - ease(2.4, 4, q.bare) * 0.75)
      const wilt = ease(2.4, 4, q.bare)
      const bend = q.lean + wilt * 0.8
      const hx = (q.hx = q.x + sin(bend) * up * 0.8)
      const hy = (q.hy = TOP - cos(bend * 0.8) * up)
      ctx.globalAlpha = 1 - ease(3.3, 4, q.bare)
      ctx.fillStyle = ctx.strokeStyle = stem
      // leaves
      const leaf = height * 0.3 * ease(0, 0.35, q.age) * (0.6 + q.tall * 0.4)
      for (const [dir, k] of [[-1, 1], [1, 0.82], [1, 0.45]]) {
        ctx.beginPath()
        ctx.moveTo(q.x, TOP)
        for (let i = 1; i <= 4; i++) {
          ctx.lineTo(q.x + dir * leaf * k * (i * 0.25), TOP - leaf * (0.42 - 0.06 * i) * (i / 2.2) * (2 - k) - 3)
          ctx.lineTo(q.x + dir * leaf * k * (i * 0.25 - 0.09), TOP - leaf * 0.1 * i * (2 - k) - 1)
        }
        ctx.lineTo(q.x + dir * 2, TOP)
        ctx.fill()
      }
      ctx.lineWidth = 2.2 + q.tall * 1.4
      ctx.beginPath()
      ctx.moveTo(q.x, TOP + 1)
      ctx.quadraticCurveTo(q.x, TOP - up * 0.55, hx, hy)
      ctx.stroke()
      const k = ball(q)
      const bloom = ease(0.38, 0.55, q.age) * (1 - ease(0.78, 0.86, q.age))
      const puff = ease(0.86, 1, q.age)
      ctx.beginPath()
      ctx.arc(hx, hy, max(3, k * 0.17), 0, 7)
      ctx.fill()
      if (bloom > 0) {
        for (const [n, r, shade] of [[22, 0.66, 0.16], [16, 0.46, 0.05], [10, 0.26, 0]]) {
          for (const [c, a] of [[flower, 1], ['#a04a00', shade]] as const) {
            ctx.fillStyle = c
            ctx.globalAlpha = a
            ctx.beginPath()
            for (let i = 0; i < n * 2; i++) {
              const a = (i / n) * PI + r * 5
              const d = k * r * bloom * (i % 2 ? 1 : 0.72)
              ctx.lineTo(hx + cos(a) * d, hy + sin(a) * d * 0.9 - (0.66 - r) * k * 0.2)
            }
            ctx.fill()
          }
        }
        ctx.globalAlpha = 1
      }
      if (puff > 0) {
        // the head the seeds stand on, then every seed in one stroke per depth
        ctx.fillStyle = '#8b7a4e'
        ctx.beginPath()
        ctx.arc(hx, hy, k * 0.14, 0, 7)
        ctx.fill()
        ctx.strokeStyle = fluff
        for (const front of [false, true]) {
          ctx.globalAlpha = (front ? 0.9 : 0.42) * puff
          ctx.lineWidth = front ? 0.9 : 0.8
          ctx.beginPath()
          for (let i = 0; i < seeds; i++) {
            const [a, r, z] = seat(i)
            if (!q.on[i] || z > 0 !== front) continue
            const e = k * (0.55 + 0.45 * puff)
            tuft(ctx, hx + cos(a) * r * e, hy + sin(a) * r * e, a, k * 0.27, hx + cos(a) * r * k * 0.14, hy + sin(a) * r * k * 0.14, 0.35 + r * 0.65)
          }
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
    }

    ctx.strokeStyle = fluff
    ctx.lineWidth = 1
    ctx.beginPath()
    const k = height * 0.075
    s.air = s.air.filter((d) => {
      if (reduced) return false
      d.t += dt
      d.vx += (sin(t * 0.9 + d.t) * 26 + 14 - d.vx) * min(1, dt * 1.15)
      d.vy += (26 + sin(d.t * 2.4) * 22 - d.vy) * min(1, dt * 1.5)
      const y0 = d.y
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.a += (clamp(d.vx * 0.006, -1.1, 1.1) - PI / 2 - d.a) * min(1, dt * 3)
      tuft(ctx, d.x, d.y, d.a, k, d.x - cos(d.a) * k * 1.7, d.y - sin(d.a) * k * 1.7, 1)
      if (y0 < TOP - k && d.y >= TOP - k * 1.6 && d.vy > 0 && d.x > SIDE + 6 && d.x < right - 6) {
        // it lands; now and then one takes root, given some room
        if (s.plants.length < maxPlants && rand() < 0.5 && s.plants.every((q) => abs(q.x - d.x) > 24)) s.plants.push(grow(d.x))
        return false
      }
      return d.y < h && d.x > -20 && d.x < w + 20 && d.y > -30
    })
    ctx.stroke()
    return !reduced && (busy || s.air.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => !!find(x, y) && 'pointer')

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** One seed: a hair from (x0, y0) to (x, y) with a little parasol on top. */
function tuft(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, k: number, x0: number, y0: number, flat: number) {
  ctx.moveTo(x0, y0)
  ctx.lineTo(x, y)
  for (let i = -2; i < 3; i++) {
    const b = a + i * 0.52 * (1.6 - flat * 0.6)
    ctx.moveTo(x, y)
    ctx.lineTo(x + cos(b) * k, y + sin(b) * k)
  }
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
