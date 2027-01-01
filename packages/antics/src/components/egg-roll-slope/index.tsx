import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface EggRollSlopeProps extends AnticProps {
  /** The area the eggs roll about in. */
  children: ReactNode
  /** CSS selector, inside this area, of what they roll on. Default "[data-ledge]". */
  targets?: string
  /** How many eggs. Default 3. */
  count?: number
  /** Length of an egg in px. Default 50. */
  size?: number
  /** Shell colours, used in turn. */
  colors?: string[]
  /** Colour of the painted bands. Default white. */
  bandColor?: string
  /** How hard a landing must be to crack one, 0 (never mind) to 1 (thin shells). Default 0.6. */
  fragile?: number
  /** Colour of the chicks. Default yellow. */
  chickColor?: string
  /** Called when a chick hatches. */
  onHatch?: () => void
  className?: string
  style?: CSSProperties
}

interface Egg {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  look: number
  cracks: number
  /** Seconds until it drops in, while it is waiting. */
  wait: number
  still: number
}
interface Chick {
  x: number
  y: number
  vy: number
  /** Seconds alive, and the way it walks. */
  age: number
  dir: number
}
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  color: string
  /** Half a shell (top 1, bottom 2) or, below 1, fluff. */
  half: number
}

const { sin, cos, sqrt, abs, min, max, exp, hypot, PI } = Math
const COLORS = ['#ff8fb1', '#7cc6fe', '#ffd166', '#9be08a']
const G = 1500

/**
 * Painted eggs lie along the top of your cards. Push them and they wobble and
 * roll, drop off the edge and bounce from card to card. A hard landing cracks
 * the shell, and out hops a chick that shakes itself and waddles off.
 */
export function EggRollSlope({
  children,
  targets = '[data-ledge]',
  count = 3,
  size = 50,
  colors = COLORS,
  bandColor = '#ffffff',
  fragile = 0.6,
  chickColor = '#ffd43b',
  onHatch,
  className,
  style,
  ...schedule
}: EggRollSlopeProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    eggs: [] as Egg[],
    chicks: [] as Chick[],
    bits: [] as Bit[],
    looks: 0,
    held: -1,
    down: false,
    gx: 0,
    gy: 0,
    lx: -1e4,
    ly: 0,
    kick: 0,
    w: 0,
  }).current
  const A = size / 2 // half the length
  const B = size * 0.385 // half the width
  /** Distance from the middle of the egg to the ground, for its angle. */
  const rest = (a: number) => sqrt((A * sin(a)) ** 2 + (B * cos(a)) ** 2)
  const shellColor = (i: number) => colors[i % colors.length] ?? COLORS[0]

  const find = (x: number, y: number) => s.eggs.findIndex((e) => e.wait <= 0 && hypot(e.x - x, e.y - y) < A + 5)

  const hatch = (e: Egg, x = e.x) => {
    const c = shellColor(e.look)
    // half 1 goes left, half 2 goes right
    for (const half of [1, 2]) s.bits.push({ x, y: e.y, vx: (half * 2 - 3) * rand(90, 190), vy: rand(-330, -230), a: e.a, va: half * 12 - 18, color: c, half })
    for (let i = 0; i < 14; i++) s.bits.push({ x, y: e.y, vx: rand(-170, 170), vy: rand(-260, 0), a: 0, va: 0, color: i % 2 ? c : chickColor, half: rand(0.3, 0.8) })
    s.bits = s.bits.slice(-90)
    if (s.chicks.length < 6) s.chicks.push({ x, y: e.y, vy: -330, age: 0, dir: Math.random() < 0.5 ? -1 : 1 })
    e.wait = rand(1.4, 2)
    e.cracks = -1 // thicker at first, so it survives dropping in
    e.look = s.looks++
    if (s.eggs[s.held] === e) s.held = -1
    onHatch?.()
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    const cr = canvas.getBoundingClientRect()
    const ledges = [...(canvas.parentElement?.querySelectorAll(targets) ?? [])].map((el) => {
      const r = el.getBoundingClientRect()
      return { l: r.left - cr.left, r: r.right - cr.left, t: r.top - cr.top, b: r.bottom - cr.top }
    })
    if (w < 40) return false
    const floor = h - 4
    // eggs come in over the highest ledge
    const high = ledges.reduce((a, b) => (b.t < a.t ? b : a), ledges[0] ?? { l: 0, r: w, t: h * 0.4, b: h })
    const start = (e: Egg, i: number, y: number) => {
      const span = high.r - high.l - size * 1.4
      e.x = high.l + size * 0.7 + (span * ((i % 3) + 0.5)) / min(3, count) + rand(-3, 3)
      e.y = y
      e.vx = e.vy = 0
      e.a = rand(-0.2, 0.2) + (i % 2 ? PI : 0)
      e.va = 0
      e.still = 0
    }
    while (s.eggs.length < count) {
      const e = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, look: s.looks++, cracks: -1, wait: 0, still: 0 }
      start(e, s.eggs.length, high.t - B - (s.eggs.length > 2 ? size : 0))
      s.eggs.push(e)
    }
    s.eggs.length = count
    // a new width: keep them spread out, and let them settle again
    const grew = w / (s.w || w)
    s.w = w

    const px = pointer.x
    const py = pointer.y
    if (pointer.down && !s.down) {
      s.held = find(px, py)
      const e = s.eggs[s.held]
      if (e) {
        s.gx = px - e.x
        s.gy = py - e.y
      }
    }
    if (!pointer.down && s.held >= 0) {
      const e = s.eggs[s.held]
      if (e) {
        e.vx = clamp(pointer.vx, -900, 900)
        e.vy = clamp(pointer.vy, -900, 900)
        e.va = e.vx / A / 2
      }
      s.held = -1
    }
    s.down = pointer.down

    let busy = s.held >= 0
    const steps = reduced ? 80 : Math.ceil(dt * 240) || 1
    const q = reduced ? 1 / 60 : dt / steps
    s.eggs.forEach((e, i) => {
      if (e.wait > 0) {
        busy = true
        e.wait -= reduced ? 9 : dt
        if (e.wait <= 0) start(e, i, -size)
        return
      }
      if (i === s.held) {
        const f = reduced ? 1 : 1 - exp(-26 * dt)
        e.x += (clamp(px - s.gx, A, w - A) - e.x) * f
        e.y += (clamp(py - s.gy, A, floor - A) - e.y) * f
        e.vy = 0
        e.still = 0
        return
      }
      if (s.kick || grew !== 1) {
        e.x *= grew
        e.vx += s.kick * rand(0.7, 1.2)
        e.still = 0
      }
      // nudged by the cursor, however fast it goes past
      if (!reduced && s.held < 0 && s.lx > -1e3) {
        const mx = px - s.lx
        const my = py - s.ly
        const go = mx * mx + my * my
        const u = go ? clamp(((e.x - s.lx) * mx + (e.y - s.ly) * my) / go, 0, 1) : 0
        if (go > 0.5 && hypot(s.lx + mx * u - e.x, s.ly + my * u - e.y) < A) {
          e.vx = clamp(e.vx * 0.5 + pointer.vx * 0.5, -520, 520)
          e.vy += clamp(pointer.vy, -600, 0) * 0.25
          e.still = 0
        }
      }
      if (e.still > 0.5) return
      busy = true
      for (let k = 0; k < steps && e.wait <= 0; k++) {
        e.vy += G * q
        e.x += e.vx * q
        e.y += e.vy * q
        e.a += e.va * q
        if (e.x < A || e.x > w - A) {
          e.x = clamp(e.x, A, w - A)
          e.vx *= -0.5
        }
        let ground = false
        const land = (top: number) => {
          e.y = top - rest(e.a)
          const speed = e.vy
          e.vy = speed > 90 ? -speed * 0.3 : 0
          ground = true
          if (speed > lerpHard(fragile) && fragile > 0) {
            e.cracks++
            if (e.cracks > 1 || speed > lerpHard(fragile) * 1.5 || top === floor) hatch(e)
          }
        }
        for (const b of ledges) {
          if (e.x > b.l && e.x < b.r) {
            if (e.y + rest(e.a) > b.t && e.y < b.t + 14 && e.vy >= 0) land(b.t)
          } else {
            // round the corner, and off the sides
            const dx = e.x - clamp(e.x, b.l, b.r)
            const dy = e.y - clamp(e.y, b.t, b.b)
            const d = hypot(dx, dy) || 1
            if (d < B) {
              e.x += (dx / d) * (B - d)
              e.y += (dy / d) * (B - d)
              const into = (e.vx * dx + e.vy * dy) / d
              if (into < 0) {
                e.vx -= (into * dx) / d
                e.vy -= (into * dy) / d
              }
            }
          }
        }
        if (e.wait <= 0 && e.y + rest(e.a) > floor) land(floor)
        if (ground) {
          // it rolls without slipping, and its long shape rocks it back
          const r = rest(e.a)
          e.vx -= ((G * (A * A - B * B) * sin(2 * e.a)) / (2 * r * r)) * 0.42 * q
          e.vx *= exp(-(abs(e.vx) < 40 ? 2.6 : 0.75) * q)
          e.va += (e.vx / r - e.va) * min(1, 30 * q)
        }
        e.still = ground && abs(e.vx) < 5 && abs(sin(e.a)) < 0.12 ? e.still + q : 0
      }
    })
    s.kick = 0
    s.lx = px
    s.ly = py
    // eggs do not pass through each other
    for (const [i, a] of s.eggs.entries()) {
      for (const b of s.eggs.slice(i + 1)) {
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = hypot(dx, dy) || 1
        const lap = (size * 0.86 - d) / 2 // below 0 when they are apart
        if (a.wait > 0 || b.wait > 0 || lap < 0.3) continue
        a.x -= (dx / d) * lap
        b.x += (dx / d) * lap
        const v = a.vx
        if ((a.vx - b.vx) * dx > 0) {
          a.vx = b.vx * 0.9
          b.vx = v * 0.9
        }
        a.still = b.still = 0
      }
    }

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    for (const e of s.eggs) {
      if (e.wait > 0) continue
      ctx.save()
      ctx.translate(e.x, e.y)
      ctx.rotate(e.a)
      egg(ctx, size, shellColor(e.look), bandColor, e.look, e.cracks)
      ctx.restore()
    }
    for (let i = s.chicks.length - 1; i >= 0; i--) {
      const c = s.chicks[i]
      busy = true
      c.age += reduced ? 9 : dt
      c.vy += G * dt
      c.y += c.vy * dt
      const z = size * 0.42
      let under = floor
      for (const b of ledges) if (c.x > b.l - 4 && c.x < b.r + 4 && c.y - z < b.t) under = min(under, b.t)
      const down = c.y > under - z
      if (down) {
        c.y = under - z
        c.vy = 0
      }
      const walk = c.age > 1.1
      // a few little hops on the way
      if (walk) c.x += c.dir * size * 1.5 * dt
      if (walk && down && Math.random() < dt * 0.9) c.vy = -260
      if (c.x < -size || c.x > w + size || reduced) {
        s.chicks.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.translate(c.x, c.y + z)
      ctx.scale((c.dir * size) / 46, size / 46)
      ctx.rotate(walk ? sin(c.age * 17) * 0.11 : sin(c.age * 44) * 0.13 * max(0, 1 - c.age))
      chick(ctx, chickColor, walk && down ? sin(c.age * 17) : 0, down ? 0 : 1, sin(t * 2.1) > 0.96)
      ctx.restore()
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.vy += (b.half < 1 ? 480 : 1000) * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.va * dt
      const fade = clamp((h + 6 - b.y) / 34, 0, 1)
      if (!fade || reduced) {
        s.bits.splice(i, 1)
        continue
      }
      busy = true
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      if (b.half < 1) {
        ctx.fillStyle = b.color
        ctx.beginPath()
        ctx.ellipse(0, 0, size * 0.07 * b.half, size * 0.045, 0, 0, TAU)
        ctx.fill()
      } else {
        const k = b.half === 1 ? -1 : 1
        ctx.beginPath()
        ctx.moveTo(k * size, -size)
        for (let n = -3; n <= 3; n++) ctx.lineTo((n % 2 ? 0.07 : -0.07) * size, n * size * 0.16)
        ctx.lineTo(k * size, size)
        ctx.clip()
        egg(ctx, size, b.color, bandColor, 0, 0)
      }
      ctx.restore()
    }
    return reduced ? s.held >= 0 || s.eggs.some((e) => e.wait > 0) : busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, (x, y) => find(x, y) >= 0, enabled)

  useEffect(() => {
    let last = scrollY
    const onScroll = () => {
      s.kick = clamp((scrollY - last) * 2.4, -170, 170)
      last = scrollY
      wake()
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])

  return (
    <AnticHost canvasRef={ref} className={className} style={{ overflow: 'hidden', ...style }}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Give the eggs a push"
          onClick={() => {
            s.kick = rand() < 0.5 ? 330 : -330
            wake()
          }}
          style={{ position: 'absolute', left: 6, top: 6, width: 36, height: 24, border: 0, background: 'none', pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}

/** Landing speed that cracks a shell. */
const lerpHard = (fragile: number) => 900 - fragile * 720

/** An egg lying along x, narrow end to the right. */
function egg(ctx: CanvasRenderingContext2D, size: number, color: string, band: string, look: number, cracks: number) {
  ctx.save()
  ctx.scale(size, size)
  ctx.beginPath()
  ctx.moveTo(0.5, 0)
  ctx.bezierCurveTo(0.5, 0.24, 0.1, 0.385, -0.13, 0.385)
  ctx.bezierCurveTo(-0.36, 0.385, -0.5, 0.2, -0.5, 0)
  ctx.bezierCurveTo(-0.5, -0.2, -0.36, -0.385, -0.13, -0.385)
  ctx.bezierCurveTo(0.1, -0.385, 0.5, -0.24, 0.5, 0)
  ctx.fillStyle = color
  ctx.fill()
  ctx.clip()
  ctx.strokeStyle = ctx.fillStyle = band
  ctx.lineWidth = 0.04
  ctx.globalAlpha *= 0.92
  ctx.beginPath()
  for (const x of [-0.27, 0.19]) {
    for (let i = -8; i <= 8; i++) {
      const y = i * 0.05
      const xx = x + (look % 2 ? sin(i * 1.55) * 0.045 : (i % 2 ? 0.04 : -0.04)) - y * y * 0.4
      if (i === -8) ctx.moveTo(xx, y)
      else ctx.lineTo(xx, y)
    }
  }
  ctx.stroke()
  ctx.beginPath()
  for (let i = -2; i <= 2; i++) {
    const y = i * 0.15
    ctx.moveTo(0.01 - y * y * 0.4, y)
    ctx.arc(-0.04 - y * y * 0.4, y, 0.05, 0, TAU)
  }
  ctx.fill()
  ctx.globalAlpha /= 0.92
  shade(ctx, ctx.createRadialGradient(-0.06, -0.06, 0.05, 0, 0, 0.52), 0.45, '50,0,70,.42')
  ctx.fillRect(-0.5, -0.5, 1, 1)
  if (cracks > 0) {
    ctx.strokeStyle = 'rgba(45,20,40,.85)'
    ctx.lineWidth = 0.026
    ctx.beginPath()
    for (let i = -4; i <= 4; i++) ctx.lineTo(i % 2 ? 0.08 : -0.05, i * 0.1)
    ctx.moveTo(-0.05, 0)
    ctx.lineTo(-0.2, 0.07)
    ctx.lineTo(-0.27, -0.02)
    ctx.stroke()
  }
  ctx.restore()
}

/** Fills with a light spot that fades out and turns dark towards the edge. */
function shade(ctx: CanvasRenderingContext2D, g: CanvasGradient, light: number, dark: string) {
  g.addColorStop(0, `rgba(255,255,255,${light})`)
  g.addColorStop(0.5, 'rgba(255,255,255,0)')
  g.addColorStop(1, `rgba(${dark})`)
  ctx.fillStyle = g
}

/** A chick standing on the origin, facing right, about 50 units tall. */
function chick(ctx: CanvasRenderingContext2D, color: string, step: number, flap: number, blink: boolean) {
  ctx.strokeStyle = '#e8792b'
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const k of [-1, 1]) {
    const x = k * 5 - 1
    const f = max(0, step * k) * 5
    ctx.moveTo(x, -10)
    ctx.lineTo(x + f * 0.5, -1 - f)
    ctx.lineTo(x + 6 + f * 0.5, -1 - f)
  }
  ctx.stroke()
  const ball = (x: number, y: number, r: number) => {
    ctx.beginPath()
    // fluffy round the edge
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU
      const d = r + (i % 2 ? 1.1 : -0.7)
      ctx.lineTo(x + cos(a) * d, y + sin(a) * d)
    }
    ctx.fillStyle = color
    ctx.fill()
    shade(ctx, ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r * 1.1), 0.6, '190,80,0,.4')
    ctx.fill()
  }
  ball(-2, -20, 14)
  ball(5, -38, 10.5)
  // wing
  ctx.save()
  ctx.translate(-6, -23)
  ctx.rotate(0.2 - flap)
  ctx.beginPath()
  ctx.ellipse(-3, 2, 8.5, 5, 0.3, 0, TAU)
  ctx.fillStyle = 'rgba(214,120,0,.4)'
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = '#f2842b'
  ctx.beginPath()
  ctx.moveTo(14, -41)
  ctx.lineTo(22, -37)
  ctx.lineTo(14, -34)
  ctx.fill()
  ctx.fillStyle = '#2b1a10'
  ctx.beginPath()
  ctx.ellipse(9, -40, 2, blink ? 0.4 : 2.4, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(9, -41.6, 1.2, 1.2)
  ctx.fillStyle = 'rgba(255,110,90,.5)'
  ctx.beginPath()
  ctx.arc(6, -34.5, 2.2, 0, TAU)
  ctx.fill()
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement.style
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) removeEventListener(type, on)
      if (shown) root.cursor = ''
    }
  }, [enabled, ref])
}
