import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface LadybugCrawlBorderProps extends AnticProps {
  /** The input, card or button they crawl round. */
  children: ReactNode
  /** How many ladybugs, at most 6. Default 2. */
  count?: number
  /** Length of a ladybug in px. Default 48. */
  size?: number
  /** Wing case colours, used in turn. */
  colors?: string[]
  /** Colour of the spots, head and legs. Default `"#2b2230"`. */
  spotColor?: string
  /** Walking speed, 1 is normal. Default 1. */
  speed?: number
  /** Corner radius of the wrapped element, in px. Default 14. */
  radius?: number
  /** Called when one lands on the cursor. */
  onVisit?: () => void
  className?: string
  style?: CSSProperties
}

interface Bug {
  /** How far round the edge it is, in px. */
  u: number
  x: number
  y: number
  a: number
  dir: number
  pause: number
  step: number
  /** Wing cases, 0 shut to 1 open. */
  open: number
  mode: 'walk' | 'fly' | 'hand'
  k: number
  x0: number
  y0: number
  a0: number
  /** Where it is off to: a place on the edge, or the cursor. */
  to: number
  hand: boolean
  time: number
}

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math
const AIR = 84 // room to fly in, on every side
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * Ladybugs walk round the border of a card, upside down along the bottom.
 * Poke one: its wing cases spring open and it whirrs off to another spot.
 * Hold the cursor still in their way and one climbs aboard, sits a while,
 * then takes off.
 */
export function LadybugCrawlBorder({
  children,
  count = 2,
  size = 48,
  colors = ['#ee3f36', '#f7a92f'],
  spotColor = '#2b2230',
  speed = 1,
  radius = 14,
  onVisit,
  className,
  style,
  ...schedule
}: LadybugCrawlBorderProps) {
  const enabled = useEnabled(schedule)
  const S = size
  const s = useRef({ bugs: [] as Bug[], was: false, still: 0, quiet: 0, bored: 0, px: 0, py: 0, cursor: '' }).current
  const hit = (x: number, y: number) => s.bugs.find((b) => b.mode !== 'fly' && hypot(x - b.x - sin(b.a) * S * 0.3, y - b.y + cos(b.a) * S * 0.3) < S * 0.62)

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const W = w - AIR * 2
    const H = h - AIR * 2
    if (W < 20 || H < 10) return
    const r = clamp(radius, 0, min(W, H) / 2)
    const sides = [W - 2 * r, H - 2 * r, W - 2 * r, H - 2 * r]
    const arc = (r * PI) / 2
    const round = 2 * (sides[0] + sides[1]) + 4 * arc
    /** The spot `u` px round the edge, clockwise from the top left. */
    const edge = (u: number): [number, number, number] => {
      u = ((u % round) + round) % round
      let x = AIR + r
      let y = AIR
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2
        if (u <= sides[i]) return [x + cos(a) * u, y + sin(a) * u, a]
        u -= sides[i]
        x += cos(a) * sides[i]
        y += sin(a) * sides[i]
        const q = r ? min(u, arc) / r : 0
        // the middle of the corner is `r` to the right of the way it walks
        const cx = x - sin(a) * r
        const cy = y + cos(a) * r
        if (u <= arc) return [cx + sin(a + q) * r, cy - cos(a + q) * r, a + q]
        u -= arc
        x = cx + sin(a + PI / 2) * r
        y = cy - cos(a + PI / 2) * r
      }
      return [x, y, 0]
    }

    const n = clamp(Math.round(count), 0, 6)
    s.bugs.length = min(s.bugs.length, n)
    while (s.bugs.length < n) {
      const i = s.bugs.length
      s.bugs.push({ u: round * ((0.12 + i * 0.29) % 1), x: 0, y: 0, a: 0, dir: i % 2 ? -1 : 1, pause: 0, step: 0, open: 0, mode: 'walk', k: 0, x0: 0, y0: 0, a0: 0, to: 0, hand: false, time: 0 })
    }

    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const moving = hypot(px - s.px, py - s.py) > 1.5
    s.px = px
    s.py = py
    const pace = hypot(pointer.vx, pointer.vy)
    s.still = moving || !pointer.inside ? 0 : s.still + dt
    s.quiet = moving && pointer.inside ? 0 : s.quiet + dt
    s.bored -= dt
    const over = hit(px, py)
    const leave = (b: Bug, hand = false) => {
      b.mode = 'fly'
      b.k = reduced ? 1 : 0
      b.x0 = b.x
      b.y0 = b.y
      b.a0 = atan2(sin(b.a), cos(b.a))
      b.to = b.u + round * rand(0.3, 0.7)
      b.hand = hand
      b.time = hand ? 1.5 : rand(1.5, 2)
    }
    if (pressed && over) {
      leave(over)
      s.bored = 4
    }
    const aboard = s.bugs.some((b) => b.mode === 'hand' || (b.mode === 'fly' && b.hand))
    // a cursor that keeps still nearby is as good a place to land as any
    if (!aboard && !reduced && s.still > 1.6 && s.quiet < 9 && s.bored <= 0 && !over) {
      const b = s.bugs.find((q) => q.mode === 'walk')
      if (b) leave(b, true)
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'

    s.bugs.forEach((b, i) => {
      let going = 0
      if (b.mode === 'walk') {
        b.pause -= dt
        if (b.pause < -rand(3, 60)) {
          b.pause = rand(0.4, 1.4)
          if (Math.random() < 0.35) b.dir *= -1
        }
        if (b.pause <= 0 && !reduced && s.quiet < 18) {
          going = b.dir * S * 0.95 * speed
          b.u += going * dt
          b.step += dt * 15 * speed
        }
        ;[b.x, b.y, b.a] = edge(b.u)
        // the cursor is in the way: climb on
        if (!aboard && s.still > 0.25 && s.bored <= 0 && !pointer.down && hypot(px - b.x, py - b.y) < S * 0.7) {
          b.mode = 'hand'
          b.time = 3.4
          onVisit?.()
        }
      } else if (b.mode === 'fly') {
        b.open = min(1, b.open + dt * 7)
        if (b.open >= 0.8 || reduced) b.k = min(1, b.k + dt / b.time)
        if (b.hand && (pace > 500 || !pointer.inside)) b.hand = false
        const [ex, ey, ea] = b.hand ? [px, py - 2, 0] : edge(b.to)
        const k = b.k * b.k * (3 - 2 * b.k)
        // up, a loop on the way, and down again
        const loop = sin(b.k * PI)
        b.x = lerp(b.x0, ex, k) + sin(b.k * TAU * 1.5) * 46 * loop * (i % 2 ? -1 : 1)
        b.y = lerp(b.y0, ey, k) - loop * 48 + sin(b.k * TAU * 2) * 16 * loop
        b.x = clamp(b.x, S * 0.8, w - S * 0.8)
        b.y = clamp(b.y, S, h - 4)
        const turn = atan2(sin(ea - b.a0), cos(ea - b.a0))
        // level out in the air, then come down feet first
        b.a = b.k < 0.25 ? lerp(b.a0, 0, b.k * 4) : b.k > 0.7 ? lerp(0, atan2(sin(ea), cos(ea)), (b.k - 0.7) / 0.3) : 0
        if (b.a0 === ea) b.a = b.a0 + turn * k
        if (b.k >= 1) {
          b.u = b.to
          b.mode = b.hand ? 'hand' : 'walk'
          b.time = 3.4
          b.pause = 0.6
          if (b.hand) onVisit?.()
        }
      } else {
        b.x = px
        b.y = py - 2
        b.a = lerp(b.a, sin(t * 2) * 0.1, min(1, dt * 10))
        b.time -= dt
        if (b.time < 2.6) b.step += dt * 9
        if (b.time <= 0 || pace > 900 || !pointer.inside) {
          leave(b)
          s.bored = 3
        }
      }
      if (b.mode !== 'fly') b.open = max(b.mode === 'hand' && b.time < 0.4 ? 0.6 : 0, b.open - dt * 5)

      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.scale(b.dir * S, S)
      ladybug(ctx, b, colors[i % colors.length] ?? '#ee3f36', spotColor, t, !!going || b.mode === 'hand', b === over)
      ctx.restore()
    })

    const want = over ? 'pointer' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (s.quiet > 19 && s.bugs.every((b) => b.mode === 'walk' && b.open <= 0))) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} bleed={AIR} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU)
  ctx.fill()
}

/** From the side, facing +x, feet on y = 0, one unit long. */
function ladybug(ctx: CanvasRenderingContext2D, b: Bug, color: string, spot: string, t: number, walking: boolean, wary: boolean) {
  const o = b.open
  const fly = b.mode === 'fly'
  const bob = walking ? abs(sin(b.step)) * 0.025 : 0
  const rim = mix(spot, '#fff', 48) // so the dark parts still read on a dark page
  ctx.strokeStyle = rim
  ctx.lineWidth = 0.065
  ctx.beginPath()
  for (let i = 0; i < 3; i++) {
    const p = b.step + i * 2.1
    const x = -0.24 + i * 0.22
    const f = walking ? cos(p) * 0.06 : 0
    ctx.moveTo(x, -0.16)
    if (fly) ctx.lineTo(x - 0.05, 0.03)
    else ctx.lineTo(x + f + 0.03, -(walking ? max(0, sin(p)) : 0) * 0.07)
  }
  ctx.stroke()
  ctx.translate(0, -bob)
  /* wings, a blur while it flies */
  if (o > 0.1) {
    ctx.save()
    ctx.translate(0.08, -0.42)
    const beat = fly ? sin(t * 95) * 0.5 : 0.2
    for (const k of [0.25, -0.35]) {
      ctx.fillStyle = 'rgba(214,232,255,.62)'
      ell(ctx, -0.3 * o, -0.28 * o, 0.44 * o, 0.14, 0.75 + (beat + k) * 0.9)
    }
    ctx.restore()
  }
  /* belly and head */
  ctx.fillStyle = spot
  ell(ctx, -0.04, -0.2, 0.38, 0.13)
  ctx.fillStyle = mix(spot, '#fff', 18)
  ell(ctx, 0.38, -0.24, 0.17, 0.17)
  ctx.strokeStyle = rim
  ctx.lineWidth = 0.035
  ctx.beginPath()
  const twitch = sin(t * 3 + b.u) * 0.03
  ctx.moveTo(0.44, -0.38)
  ctx.quadraticCurveTo(0.5, -0.52, 0.6, -0.5 + twitch)
  ctx.moveTo(0.38, -0.39)
  ctx.quadraticCurveTo(0.4, -0.56, 0.5, -0.6 - twitch)
  ctx.stroke()
  ctx.fillStyle = rim
  ell(ctx, 0.6, -0.5 + twitch, 0.032, 0.032)
  ell(ctx, 0.5, -0.6 - twitch, 0.032, 0.032)
  const shut = (t * 0.3 + b.x0) % 1 > 0.96
  ctx.fillStyle = '#fff'
  ell(ctx, 0.43, -0.27, 0.085, shut ? 0.012 : wary ? 0.105 : 0.09)
  if (!shut) {
    ctx.fillStyle = '#15101a'
    ell(ctx, 0.455, -0.26, 0.045, 0.055)
    ctx.fillStyle = '#fff'
    ell(ctx, 0.468, -0.285, 0.016, 0.016)
  }
  ctx.fillStyle = 'rgba(255,120,130,.6)'
  ell(ctx, 0.36, -0.165, 0.04, 0.025)
  /* wing cases: two half domes that swing up and back */
  for (const k of [1, 0]) {
    ctx.save()
    ctx.translate(0.22, -0.4)
    ctx.rotate(o * (0.95 + k * 0.4))
    ctx.translate(-0.22, 0.4)
    const g = ctx.createRadialGradient(-0.02, -0.5, 0.03, -0.08, -0.25, 0.52)
    g.addColorStop(0, mix(color, '#fff', 55))
    g.addColorStop(0.35, color)
    g.addColorStop(1, mix(color, '#4a0010', 45))
    ctx.fillStyle = k ? mix(color, '#4a0010', 35) : g
    ctx.beginPath()
    ctx.moveTo(-0.5, -0.12)
    ctx.bezierCurveTo(-0.52, -0.74, 0.24, -0.78, 0.32, -0.16)
    ctx.quadraticCurveTo(-0.08, -0.07, -0.5, -0.12)
    ctx.fill()
    if (!k) {
      ctx.clip()
      ctx.fillStyle = spot
      for (const [x, y, r] of [[-0.3, -0.27, 0.085], [-0.06, -0.24, 0.075], [-0.16, -0.47, 0.085], [0.1, -0.43, 0.075], [0.19, -0.19, 0.06]]) ell(ctx, x, y, r, r)
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      ell(ctx, -0.04, -0.535, 0.09, 0.028, 0.1)
    }
    ctx.restore()
  }
}
