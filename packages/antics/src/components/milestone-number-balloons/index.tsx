import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, prefersReducedMotion, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface MilestoneNumberBalloonsProps extends AnticProps {
  /** The card the strings are tied to. */
  children: ReactNode
  /** The number, or up to 8 characters. Change it and new balloons blow up. Default `"1000"`. */
  value?: string
  /** Height of a balloon in px. Default 92. */
  size?: number
  /** Foil colours, repeated in turn. */
  colors?: string[]
  /** String length in px. Default 70. */
  tether?: number
  /** Blow up a new set once every balloon has popped. Default true. */
  refill?: boolean
  /** Called when a balloon pops, with the number still floating. */
  onPop?: (left: number) => void
  className?: string
  style?: CSSProperties
}

interface Balloon {
  ch: string
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  /** Seconds since it began to fill; negative while it waits its turn. */
  age: number
  popped: boolean
  /** Where it was last frame, to tell when it has settled. */
  lx: number
  ly: number
}
interface Shard {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  r: number
  age: number
  color: string
}

const COLORS = ['#f4b942', '#f4b942', '#f4b942']
const SIDE = 110
const FONT = '900 100px "Arial Rounded MT Bold","Nunito",system-ui,sans-serif'
const { abs, cos, exp, hypot, max, min, sin } = Math

/**
 * The digits of a milestone as big foil balloons, tied to the card with
 * string. Bat them about, tug them, and pop them one by one.
 */
export function MilestoneNumberBalloons({
  children,
  value = '1000',
  size = 92,
  colors = COLORS,
  tether = 70,
  refill = true,
  onPop,
  className,
  style,
  ...schedule
}: MilestoneNumberBalloonsProps) {
  const enabled = useEnabled(schedule)
  const text = String(value).slice(0, 8)
  const hits = useRef<(HTMLButtonElement | null)[]>([])
  const s = useRef({
    list: [] as Balloon[],
    shards: [] as Shard[],
    text: '',
    held: -1,
    gx: 0,
    gy: 0,
    moved: 0,
    empty: 0,
    calm: 0,
  }).current

  const fill = () => {
    s.text = text
    s.held = -1
    s.empty = 0
    s.list = [...text].map((ch, i) => ({ ch, x: -1, y: 0, vx: 0, vy: 0, a: rand(-0.1, 0.1), va: 0, age: -i * 0.16, popped: false, lx: 0, ly: 0 }))
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (s.text !== text || s.list.length !== text.length) fill()
    const n = s.list.length
    const Z = size
    const top = Z + tether + 40 // the card's top edge
    // squeeze the row in when the card is narrow
    const gap = min(Z * 0.74, (w - SIDE * 2 + 40) / max(1, n))
    const foot = (i: number) => w / 2 + (i - (n - 1) / 2) * gap * 0.62
    let busy = false
    let left = 0

    if (s.held >= 0 && !pointer.down) {
      const b = s.list[s.held]
      s.held = -1
      if (b && s.moved < 7) burst(b)
    }
    ctx.lineWidth = 1.4
    for (let i = 0; i < n; i++) {
      const b = s.list[i]
      const fx = foot(i)
      const home = w / 2 + (i - (n - 1) / 2) * gap
      b.age += dt
      if (b.popped) continue
      left++
      if (b.x < 0) {
        b.x = fx
        b.y = top - 6
      }
      if (reduced) {
        b.age = 9
        if (s.held !== i) {
          b.x = home
          b.y = top - tether - Z * 0.52
          b.a = 0
        }
      }
      const g = clamp(b.age / 0.75, 0, 1)
      if (g < 1) busy = true
      if (!g) continue

      /* lift, drag, a string that only pulls */
      const drag = exp(-dt * 2.6)
      if (s.held === i) {
        const tx = pointer.x - s.gx
        const ty = pointer.y - s.gy
        s.moved += abs(tx - b.x) + abs(ty - b.y)
        const k = reduced ? 1 : min(1, dt * 24)
        b.vx = clamp(((tx - b.x) * k) / max(dt, 0.004), -1500, 1500)
        b.vy = clamp(((ty - b.y) * k) / max(dt, 0.004), -1500, 1500)
        busy = true
      } else if (!reduced) {
        b.vy -= 560 * g * dt
        b.vx += (home - b.x) * 9 * dt
        const near = 1 - hypot(pointer.x - b.x, pointer.y - b.y) / (Z * 0.55)
        if (pointer.inside && near > 0 && s.held < 0) {
          b.vx += clamp(pointer.vx, -1600, 1600) * near * dt * 9
          b.vy += clamp(pointer.vy, -1600, 1600) * near * dt * 9
          b.va += clamp(pointer.vx, -1600, 1600) * near * dt * 0.03
        }
        b.vx *= drag
        b.vy *= drag
      }
      if (!reduced || s.held === i) {
        b.x += b.vx * dt
        b.y += b.vy * dt
      }
      // the knot at the foot of the balloon
      let kx = b.x - sin(b.a) * Z * 0.5 * g
      let ky = b.y + cos(b.a) * Z * 0.5 * g
      const dx = kx - fx
      const dy = ky - top
      const d = hypot(dx, dy)
      const reach = tether * (s.held === i ? 1.35 : 1)
      if (d > reach && d) {
        const e = (d - reach) / d
        b.x -= dx * e
        b.y -= dy * e
        const out = (b.vx * dx + b.vy * dy) / d
        if (out > 0 && s.held !== i) {
          b.vx -= (dx / d) * out
          b.vy -= (dy / d) * out
        }
        b.va -= clamp(dx / d, -1, 1) * dt * 5
        kx = b.x - sin(b.a) * Z * 0.5 * g
        ky = b.y + cos(b.a) * Z * 0.5 * g
      }
      b.va += (-b.a * 26 - b.va * 3.4) * dt
      b.a = clamp(b.a + b.va * dt, -0.8, 0.8)

      /* neighbours nudge each other */
      if (!reduced)
        for (let j = 0; j < i; j++) {
          const o = s.list[j]
          if (o.popped || o.x < 0) continue
          const ex = b.x - o.x
          const ey = b.y - o.y
          const l = hypot(ex, ey) || 1
          const over = min(gap * 0.98, Z * 0.7) - l
          if (over <= 0) continue
          const push = (over / l) * 0.25
          b.x += ex * push
          b.y += ey * push
          o.x -= ex * push
          o.y -= ey * push
          // they lean on each other instead of bouncing for ever
          const k = min(1, dt * 6)
          const v = (b.vx - o.vx) * 0.5 * k
          b.vx -= v
          o.vx += v
        }

      const slack = max(0, reach - d) * 0.5
      ctx.strokeStyle = 'rgba(215,222,235,.75)'
      ctx.beginPath()
      ctx.moveTo(fx, top)
      ctx.bezierCurveTo(fx + slack, top - (top - ky) * 0.35, kx - slack, ky + (top - ky) * 0.35, kx, ky)
      ctx.stroke()
      ctx.fillStyle = 'rgba(215,222,235,.9)'
      ctx.beginPath()
      ctx.arc(fx, top, 2.6, 0, 7)
      ctx.fill()
    }
    for (const b of s.list) {
      if (!b.popped && abs(b.x - b.lx) + abs(b.y - b.ly) + abs(b.va) * 0.2 > 0.16) busy = true
      b.lx = b.x
      b.ly = b.y
    }
    s.calm = busy ? 0 : s.calm + dt
    for (let i = 0; i < n; i++) {
      const b = s.list[i]
      const el = hits.current[i]
      const g = clamp(b.age / 0.75, 0, 1)
      if (el) {
        el.style.display = b.popped || g < 0.5 ? 'none' : ''
        el.style.transform = `translate(${b.x - SIDE - Z * 0.4}px,${b.y - top - Z * 0.5}px)`
      }
      if (b.popped || !g) continue
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      // fills with a wobble
      const e = 1 - (1 - g) ** 3
      const puff = e * (1 + sin(g * 16) * 0.12 * (1 - g))
      ctx.scale(((0.3 + 0.7 * e) * puff * Z) / 100, (puff * Z) / 100)
      foil(ctx, b.ch, colors[i % colors.length] || '#f4b942', b.a)
      ctx.restore()
    }

    for (let i = s.shards.length - 1; i >= 0; i--) {
      const p = s.shards[i]
      p.age += dt / 1.3
      if (p.age > 1) {
        s.shards.splice(i, 1)
        continue
      }
      p.vx *= exp(-dt * 2.4)
      p.vy = p.vy * exp(-dt * 2.4) + 620 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += dt * 9
      ctx.save()
      ctx.globalAlpha = min(1, 2.4 * (1 - p.age))
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      ctx.scale(1, cos(p.a * 1.3))
      ctx.fillStyle = i % 4 ? p.color : '#fff'
      ctx.beginPath()
      ctx.moveTo(-p.r, -p.r * 0.5)
      ctx.lineTo(p.r, -p.r * 0.7)
      ctx.lineTo(p.r * 0.4, p.r)
      ctx.fill()
      ctx.restore()
    }

    if (!left && n && refill) {
      s.empty += dt
      busy = true
      if (s.empty > 1.6 || reduced) fill()
    }
    if (reduced) return !left && refill && n > 0
    return s.calm < 0.3 || s.shards.length > 0
  }

  const burst = (b: Balloon) => {
    b.popped = true
    const color = colors[s.list.indexOf(b) % colors.length] || '#f4b942'
    for (let i = 0; i < 26 && s.shards.length < 130 && !prefersReducedMotion(); i++) {
      const a = rand(0, 6.3)
      const v = rand(140, 620)
      s.shards.push({ x: b.x + cos(a) * size * 0.2, y: b.y + sin(a) * size * 0.3, vx: cos(a) * v, vy: sin(a) * v - 80, a, r: rand(4, 10), age: 0, color })
    }
    // the bang shoves the others
    let left = 0
    for (const o of s.list) {
      if (o.popped) continue
      left++
      const d = hypot(o.x - b.x, o.y - b.y) || 1
      const p = 26000 / (d + 60)
      o.vx += ((o.x - b.x) / d) * p
      o.vy += ((o.y - b.y) / d) * p
      o.va += ((o.x - b.x) / d) * 2
    }
    onPop?.(left)
  }

  /** A puffy foil character: stacked outlines, each a little smaller, lighter and higher. */
  const foil = (ctx: CanvasRenderingContext2D, ch: string, color: string, lean: number) => {
    ctx.font = FONT
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.lineJoin = 'round'
    const y = 36
    const layer = (width: number, dx: number, dy: number, style: string, alpha: number) => {
      ctx.globalAlpha = alpha
      ctx.strokeStyle = ctx.fillStyle = style
      ctx.lineWidth = width
      ctx.strokeText(ch, dx, y + dy)
      if (width > 3) ctx.fillText(ch, dx, y + dy)
    }
    // the filling neck
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-4, 40)
    ctx.lineTo(4, 40)
    ctx.lineTo(6, 52)
    ctx.lineTo(-6, 52)
    ctx.fill()
    layer(26, 0, 0, color, 1)
    layer(26, 0, 0, '#2a1000', 0.42) // seam
    layer(20, 0, 0, color, 1)
    layer(13, 2, 3, '#3a1600', 0.13)
    layer(12, -1.5, -2, '#fff', 0.12)
    layer(5, -2.5, -3.5, '#fff', 0.14)
    layer(1.4, -5 - lean * 6, -7, '#fff', 0.55)
    ctx.globalAlpha = 1
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(wake, [text])

  return (
    <AnticHost canvasRef={ref} bleed={[size + tether + 40, SIDE, 40, SIDE]} className={className} style={style}>
      {children}
      {enabled &&
        [...text].map((ch, i) => (
          <button
            key={i}
            ref={(el) => void (hits.current[i] = el)}
            type="button"
            aria-label={`Pop the ${ch} balloon`}
            onPointerDown={(e) => {
              const b = s.list[i]
              if (e.button || !b) return
              const r = ref.current!.getBoundingClientRect()
              s.gx = e.clientX - r.left - b.x
              s.gy = e.clientY - r.top - b.y
              s.moved = 0
              s.held = i
              wake()
            }}
            onClick={(e) => {
              if (e.detail || !s.list[i] || s.list[i].popped) return
              burst(s.list[i])
              wake()
            }}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: size * 0.8,
              height: size,
              padding: 0,
              border: 0,
              borderRadius: 24,
              background: 'none',
              cursor: 'grab',
              touchAction: 'none',
              zIndex: 2,
            }}
          />
        ))}
    </AnticHost>
  )
}
