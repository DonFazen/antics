import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SunflowerFollowCursorProps extends AnticProps {
  /** The card the sunflowers stand on. */
  children?: ReactNode
  /** How many sunflowers. Fewer are planted when there is no room. Default 5. */
  count?: number
  /** Radius of a flower in px. Default 36. */
  size?: number
  /** Height of the tallest one in px. Default 128. */
  height?: number
  /** Petals on each flower. Default 17. */
  petals?: number
  /** Petal colour. Default `"#ffc21f"`. */
  petal?: string
  /** Colour of the middle. Default `"#5b3218"`. */
  middle?: string
  /** Colour of stems and leaves. Default `"#4f9d3f"`. */
  stem?: string
  className?: string
  style?: CSSProperties
}

interface Flower {
  x: number
  tall: number
  /** Head position and speed. */
  hx: number
  hy: number
  vx: number
  vy: number
  /** Where the face points: -1..1 each way. */
  fx: number
  fy: number
  /** Growth per petal, 0..1. */
  p: number[]
}
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  seed: boolean
}

const { min, max, abs, hypot, sin, cos, PI } = Math
const TOP = 250
const SIDE = 60
const BELOW = 60

/**
 * A row of sunflowers on your card that turn to face the cursor as if it were
 * the sun. Pull a head down and let go: it springs back and flings out seeds
 * and petals, which then grow back. When the cursor leaves they hang their
 * heads.
 */
export function SunflowerFollowCursor({
  children,
  count = 5,
  size = 36,
  height = 128,
  petals = 17,
  petal = '#ffc21f',
  middle = '#5b3218',
  stem = '#4f9d3f',
  className,
  style,
  ...schedule
}: SunflowerFollowCursorProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    list: [] as Flower[],
    bits: [] as Bit[],
    key: '',
    held: null as Flower | null,
    gx: 0,
    gy: 0,
    was: false,
    /** Seconds since the sun went away, and whether it was ever there. */
    dark: 0,
    seen: false,
    droop: 0,
  }).current

  const home = (f: Flower) => TOP - height * f.tall
  const find = (x: number, y: number) => s.list.find((f) => hypot(x - f.hx, y - f.hy) < size * 0.95)
  const shed = (f: Flower, power: number) => {
    const n = Math.round(clamp(power, 0, 1) * petals)
    for (let k = 0; k < n; k++) {
      const i = (rand() * petals) | 0
      if (f.p[i] < 0.8) continue
      f.p[i] = -rand(0, 0.5) // waits a little, then grows again
      const a = (i / petals) * PI * 2
      s.bits.push({ x: f.hx + cos(a) * size * 0.7, y: f.hy + sin(a) * size * 0.7, vx: cos(a) * 190 + f.vx * 0.15, vy: sin(a) * 170 - 90, a, va: rand(-5, 5), seed: false })
    }
    for (let k = 0; k < n * 1.3; k++) {
      const a = rand(0, PI * 2)
      const v = rand(160, 460)
      s.bits.push({ x: f.hx, y: f.hy, vx: cos(a) * v, vy: sin(a) * v - 130, a, va: rand(-14, 14), seed: true })
    }
    if (s.bits.length > 150) s.bits.splice(0, s.bits.length - 150)
  }

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    const span = w - SIDE * 2
    if (span < 40) return false
    const key = [w, count, size, height, petals].join()
    if (key !== s.key) {
      s.key = key
      s.held = null
      const n = clamp(Math.floor(span / (size * 1.75)), 1, count)
      s.list = Array.from({ length: n }, (_, i) => {
        const tall = [0.84, 1, 0.74, 0.94, 0.8, 1, 0.7, 0.9][i % 8]
        const x = SIDE + (span * (i + 0.5)) / n
        return { x, tall, hx: x, hy: TOP - height * tall, vx: 0, vy: 0, fx: 0, fy: 0.1, p: Array<number>(petals).fill(1) }
      })
    }

    if (p.down && !s.was) {
      s.held = find(p.x, p.y) ?? null
      if (s.held) {
        s.gx = p.x - s.held.hx
        s.gy = p.y - s.held.hy
      }
    }
    if (!p.down && s.held) {
      const f = s.held
      s.held = null
      const pull = hypot(f.hx - f.x, f.hy - home(f)) / size
      if (reduced) f.p.fill(1)
      else shed(f, 0.22 + pull * 0.42) // a tap shakes a few loose, a long pull nearly all
      f.vx += (f.x - f.hx) * 6
      f.vy += (home(f) - f.hy) * 6
      if (pull < 0.4) f.vy += 260
    }
    s.was = p.down

    // `x` is far off screen until the pointer moves; after it leaves, wait a moment
    const sun = p.x > -1e3 && (p.inside || hypot(p.x - w / 2, p.y - h / 2) < 1600)
    s.seen ||= sun
    s.dark = p.inside || !s.seen ? 0 : s.dark + dt
    const gone = s.dark > 1.6 && !reduced
    s.droop += (+gone - s.droop) * min(1, dt * (gone ? 2.6 : 5))

    let busy = !!s.held || (s.dark > 0 && s.dark < 1.7) || abs(+gone - s.droop) > 0.01
    const steps = max(1, Math.ceil(dt / 0.008))
    const q = dt / steps
    s.list.forEach((f, i) => {
      const y0 = home(f) + s.droop * size * 0.5
      const x0 = f.x + s.droop * size * 0.42 * (i % 2 ? 1 : -1)
      for (let k = 0; k < steps; k++) {
        if (f === s.held) {
          // the stem gives, but it is rooted
          let dx = p.x - s.gx - f.x
          let dy = p.y - s.gy - TOP
          const far = hypot(dx, dy)
          const most = height * f.tall + size * 1.5
          if (far > most) [dx, dy] = [(dx / far) * most, (dy / far) * most]
          f.hx += (f.x + dx - f.hx) * min(1, reduced ? 1 : q * 40)
          f.hy += (min(TOP - size * 0.6, TOP + dy) - f.hy) * min(1, reduced ? 1 : q * 40)
          f.vx = f.vy = 0
        } else if (reduced) [f.hx, f.hy] = [x0, y0]
        else {
          f.vx += ((x0 - f.hx) * 190 - f.vx * 7.5) * q
          f.vy += ((y0 - f.hy) * 190 - f.vy * 7.5) * q
          f.hx += f.vx * q
          f.hy = min(TOP - size * 0.5, f.hy + f.vy * q)
        }
      }
      // turn to the sun, a little later the further down the row
      const dx = p.x - f.hx
      const dy = p.y - f.hy
      const d = hypot(dx, dy)
      const tx = sun ? (dx / (d + 90)) * (1 - s.droop) : 0
      const ty = sun ? (dy / (d + 90)) * (1 - s.droop) + s.droop * 0.95 : 0.1
      const k = reduced ? 1 : min(1, dt * (7 - (i % 3) * 1.6))
      f.fx += (tx - f.fx) * k
      f.fy += (ty - f.fy) * k
      if (abs(tx - f.fx) + abs(ty - f.fy) > 0.004 || abs(f.vx) + abs(f.vy) > 2) busy = true
      f.p.forEach((g, j) => {
        if (g >= 1) return
        f.p[j] = min(1, g + dt * 0.55)
        busy = true
      })
    })

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    s.list.forEach((f) => stalk(ctx, f, size, stem, home(f)))
    for (const f of s.list) if (f !== s.held) face(ctx, f, size, petal, middle, stem)
    if (s.held) face(ctx, s.held, size, petal, middle, stem)
    s.bits = s.bits.filter((b) => {
      if (reduced) return false
      const air = b.seed ? 0.4 : 2.6
      b.vy += (b.seed ? 1000 : 300) * dt
      b.vx *= 1 - air * dt
      b.vy *= 1 - air * dt
      b.x += (b.vx + (b.seed ? 0 : sin(b.a * 1.4) * 40)) * dt
      b.y += b.vy * dt
      b.a += b.va * dt
      ctx.save()
      ctx.globalAlpha = clamp((h - b.y) / 60, 0, 1)
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      if (b.seed) {
        ctx.fillStyle = '#2b2320'
        ctx.beginPath()
        ctx.ellipse(0, 0, 4.6, 2.5, 0, 0, 7)
        ctx.fill()
        ctx.fillStyle = '#efe6d6'
        ctx.fillRect(-3, -0.5, 6, 1)
      } else {
        ctx.scale(1, 0.45 + 0.55 * abs(sin(b.a * 2)))
        blade(ctx, -size * 0.3, size * 0.62, size * 0.17)
        ctx.fillStyle = petal
        ctx.fill()
      }
      ctx.restore()
      return b.y < h
    })
    return !reduced && (busy || s.bits.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : !!find(x, y) && 'grab'))

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** A petal or a leaf along +x. */
function blade(ctx: CanvasRenderingContext2D, x: number, long: number, wide: number) {
  ctx.beginPath()
  ctx.moveTo(x, 0)
  ctx.quadraticCurveTo(x + long * 0.45, -wide * 1.7, x + long, 0)
  ctx.quadraticCurveTo(x + long * 0.45, wide * 1.7, x, 0)
}

function stalk(ctx: CanvasRenderingContext2D, f: Flower, size: number, color: string, y0: number) {
  const mx = f.x + (f.hx - f.x) * 0.25
  const my = TOP - (TOP - f.hy) * 0.62
  const line = () => {
    ctx.beginPath()
    ctx.moveTo(f.x, TOP + 1)
    ctx.quadraticCurveTo(mx, my, f.hx, f.hy)
    ctx.stroke()
  }
  ctx.strokeStyle = color
  ctx.lineWidth = size * 0.17
  line()
  ctx.strokeStyle = 'rgba(255,255,200,.22)'
  ctx.lineWidth = size * 0.05
  line()
  for (const [u, dir] of [[0.24, -1], [0.42, 1]]) {
    const x = (1 - u) ** 2 * f.x + 2 * u * (1 - u) * mx + u * u * f.hx
    const y = (1 - u) ** 2 * TOP + 2 * u * (1 - u) * my + u * u * f.hy
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(dir, 1)
    ctx.rotate(-0.5 + clamp((f.hy - y0) / 120, -0.5, 1.1))
    blade(ctx, 0, size * 0.92, size * 0.24)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = 'rgba(10,50,10,.4)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(2, 0)
    ctx.lineTo(size * 0.74, 0)
    ctx.stroke()
    ctx.restore()
  }
}

function face(ctx: CanvasRenderingContext2D, f: Flower, size: number, petal: string, middle: string, stem: string) {
  const n = f.p.length
  const { fx, fy } = f
  // the disc slides towards the sun and the far petals get shorter: it reads as turning
  const ox = fx * size * 0.24
  const oy = fy * size * 0.24
  const squash = 1 - hypot(fx, fy) * 0.2
  const turn = Math.atan2(fy, fx)
  ctx.save()
  ctx.translate(f.hx, f.hy)
  ctx.fillStyle = stem
  ctx.beginPath()
  ctx.arc(-ox * 0.5, -oy * 0.5, size * 0.42, 0, 7)
  ctx.fill()
  ctx.rotate(turn)
  ctx.scale(squash, 1)
  ctx.rotate(-turn)
  for (const back of [true, false]) {
    for (let i = 0; i < n; i++) {
      const g = max(0, f.p[i])
      if (!g) continue
      const a = ((i + (back ? 0.5 : 0)) / n) * PI * 2
      const near = cos(a) * fx + sin(a) * fy
      ctx.save()
      ctx.translate(ox * 0.6, oy * 0.6)
      ctx.rotate(a + sin(i * 4.7) * 0.07)
      blade(ctx, size * 0.32, size * (back ? 0.72 : 0.66) * g * (1 - near * 0.3), size * 0.15 * (0.5 + g / 2))
      ctx.fillStyle = petal
      ctx.fill()
      ctx.fillStyle = back ? 'rgba(190,80,0,.4)' : `rgba(200,90,0,${0.08 + (i % 3) * 0.05})`
      ctx.fill()
      ctx.restore()
    }
  }
  const r = size * 0.45
  const g = ctx.createRadialGradient(ox - r * 0.25, oy - r * 0.3, r * 0.1, ox, oy, r)
  ctx.beginPath()
  ctx.arc(ox, oy, r, 0, 7)
  ctx.fillStyle = middle
  ctx.fill()
  g.addColorStop(0, 'rgba(255,190,110,.38)')
  g.addColorStop(0.55, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(20,5,0,.55)')
  ctx.fillStyle = g
  ctx.fill()
  // seeds in a spiral
  for (let i = 1; i < 60; i++) {
    const d = r * 0.93 * Math.sqrt(i / 60)
    const a = i * 2.39996
    ctx.fillStyle = i < 20 ? 'rgba(170,190,90,.6)' : i % 2 ? 'rgba(255,190,90,.55)' : 'rgba(20,8,0,.5)'
    ctx.beginPath()
    ctx.arc(ox + fx * r * 0.12 * (1 - i / 60) + cos(a) * d, oy + fy * r * 0.12 * (1 - i / 60) + sin(a) * d, size * 0.026, 0, 7)
    ctx.fill()
  }
  ctx.restore()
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
