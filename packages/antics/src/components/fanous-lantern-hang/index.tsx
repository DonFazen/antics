import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface FanousLanternHangProps extends AnticProps {
  /** The bar the lanterns hang from. */
  children: ReactNode
  /** How many lanterns. Default 3. */
  count?: number
  /** Height of a lantern in px. Default 120. */
  size?: number
  /** Length of the longest chain in px. Default 56. */
  chain?: number
  /** Glass colours, used in turn. */
  colors?: string[]
  /** Colour of the metal. Default brass. */
  metalColor?: string
  /** How many are lit to begin with. Default 1. */
  lit?: number
  /** Strength of the light on the page, 0 to 1. Default 0.7. */
  glow?: number
  /** Called when one is lit or put out. */
  onLight?: (index: number, lit: boolean) => void
  className?: string
  style?: CSSProperties
}

interface Lamp {
  /** Swing, and its speed. */
  a: number
  va: number
  lit: boolean
  /** Brightness on its way to lit or not. */
  glow: number
  dglow: number
}

const { sin, cos, abs, exp, atan2, hypot, min, max, PI } = Math
const REACH = 150 // room for the light under the lanterns
const COLORS = ['#e0304e', '#1fa37a', '#2f6fe0', '#e58a1c']
const CHAINS = [0.55, 1, 0.7, 0.9, 0.5]

/**
 * Brass and coloured-glass lanterns hang from the bar on chains. Tap one and
 * it lights: the glass glows and throws a pattern of coloured stars over the
 * page. Pull it, or bat it, and it swings, and the whole pattern swings too.
 */
export function FanousLanternHang({
  children,
  count = 3,
  size = 120,
  chain = 56,
  colors = COLORS,
  metalColor = '#d6a243',
  lit = 1,
  glow = 0.7,
  onLight,
  className,
  style,
  ...schedule
}: FanousLanternHangProps) {
  const enabled = useEnabled(schedule)
  const [on, setOn] = useState<boolean[]>([])
  const s = useRef({ lamps: [] as Lamp[], w: 0, base: 0, held: -1, moved: false, down: false, sx: 0, sy: 0, lx: -1e4, ly: 0, kick: 0, sparks: [] as { x: number; y: number; vx: number; vy: number; life: number }[] }).current

  const hang = (i: number) => (s.w * (i + 0.5)) / count
  const drop = (i: number) => CHAINS[i % 5] * chain
  /** Middle of the glass. */
  const mid = (i: number) => {
    const d = drop(i) + size * 0.55
    const a = s.lamps[i]?.a ?? 0
    return [hang(i) + sin(a) * d, s.base + cos(a) * d]
  }
  const find = (x: number, y: number) => {
    for (let i = 0; i < s.lamps.length; i++) {
      const [mx, my] = mid(i)
      if (abs(x - mx) < size * 0.33 && abs(y - my) < size * 0.55) return i
    }
    return -1
  }

  useEffect(() => {
    s.lamps = Array.from({ length: count }, (_, i) => {
      // the middle one first
      const order = abs(i - (count - 1) / 2) * 2 - (i % 2) * 0.1
      const rank = Array.from({ length: count }, (_, k) => abs(k - (count - 1) / 2) * 2 - (k % 2) * 0.1).filter((o, k) => o < order || (o === order && k < i)).length
      const is = rank < lit
      return { a: 0, va: rand(-0.5, 0.5), lit: is, glow: is ? 1 : 0, dglow: 0 }
    })
    setOn(s.lamps.map((l) => l.lit))
    wake()
  }, [count, lit, enabled])

  const light = (i: number) => {
    const l = s.lamps[i]
    if (!l) return
    l.lit = !l.lit
    l.dglow = l.lit ? 9 : 0
    if (l.lit) {
      const [x, y] = mid(i)
      for (let k = 0; k < 14; k++) s.sparks.push({ x, y, vx: rand(-90, 90), vy: rand(-170, 10), life: rand(0.5, 1) })
      s.sparks = s.sparks.slice(-60)
    }
    setOn(s.lamps.map((o) => o.lit))
    onLight?.(i, l.lit)
    wake()
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (!w) return false // hidden for now
    s.w = w
    s.base = h - chain - size - REACH
    const { x: px, y: py } = pointer
    if (pointer.down && !s.down) {
      s.held = find(px, py)
      s.moved = false
      s.sx = px
      s.sy = py
    }
    if (s.held >= 0) {
      if (hypot(px - s.sx, py - s.sy) > 6) s.moved = true
      if (!pointer.down) {
        if (!s.moved) light(s.held)
        s.held = -1
      }
    }
    s.down = pointer.down

    let busy = s.held >= 0
    s.lamps.forEach((l, i) => {
      const d = drop(i) + size * 0.55
      if (reduced) {
        l.a = l.va = 0
        l.glow = l.lit ? 1 : 0
        return
      }
      if (s.held === i && s.moved) {
        const want = clamp(atan2(px - hang(i), max(20, py - s.base)), -1.15, 1.15)
        const next = lerp(l.a, want, 1 - exp(-20 * dt))
        l.va = clamp((next - l.a) / (dt + 1e-3), -6, 6)
        l.a = next
      } else {
        // the cursor bats it as it goes past
        const [mx, my] = mid(i)
        const gx = px - s.lx
        const gy = py - s.ly
        const len = gx * gx + gy * gy
        const u = len ? clamp(((mx - s.lx) * gx + (my - s.ly) * gy) / len, 0, 1) : 0
        if (s.held < 0 && s.lx > -1e3 && len > 4 && abs(s.lx + gx * u - mx) < size * 0.26 && abs(s.ly + gy * u - my) < size * 0.5) l.va = clamp(l.va + clamp(pointer.vx, -900, 900) * 0.0009, -4, 4)
        l.va += s.kick * (i % 2 ? 0.8 : 1)
        l.va += (-sin(l.a) * 1500 / d - l.va * (abs(l.va) + abs(l.a) < 0.4 ? 3 : 1.1)) * dt
        l.a += l.va * dt
        // it stops against the bar
        if (abs(l.a) > 1.2) {
          l.a = clamp(l.a, -1.2, 1.2)
          l.va *= -0.3
        }
      }
      l.dglow += (((l.lit ? 1 : 0) - l.glow) * 90 - l.dglow * 11) * dt
      l.glow = clamp(l.glow + l.dglow * dt, 0, 1.4)
      if (abs(l.a) + abs(l.va) > 0.012 || abs(l.dglow) > 0.02 || abs(l.glow - (l.lit ? 1 : 0)) > 0.01) busy = true
    })
    // neighbours cannot swing through each other
    for (let i = 1; i < s.lamps.length; i++) {
      const a = s.lamps[i - 1]
      const b = s.lamps[i]
      const [ax, ay] = mid(i - 1)
      const [bx, by] = mid(i)
      const lap = size * 0.46 - (bx - ax)
      if (lap > 0 && abs(by - ay) < size * 0.8) {
        const f = lap / 2 / (chain + size * 0.5)
        a.a -= f
        b.a += f
        const v = (a.va + b.va) / 2
        const k = max(0, a.va - b.va) * 0.35
        a.va = v - k
        b.va = v + k
      }
    }
    s.kick = 0
    s.lx = px
    s.ly = py

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    // light first, so the lanterns stand in front of it
    s.lamps.forEach((l, i) => {
      if (l.glow < 0.01) return
      const [x, y] = mid(i)
      rays(ctx, x, y, l.a, size, colors[i % colors.length] ?? COLORS[0], colors[(i + 1) % colors.length] ?? COLORS[1], l.glow * glow, h)
    })
    // and fades out before the edges of the canvas
    ctx.globalCompositeOperation = 'destination-in'
    for (const g of [ctx.createLinearGradient(0, 0, w, 0), ctx.createLinearGradient(0, 0, 0, h)]) {
      for (const [at, a] of [[0, 0], [0.2, 1], [0.7, 1], [1, 0]]) g.addColorStop(at, `rgba(0,0,0,${a})`)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }
    ctx.globalCompositeOperation = 'source-over'
    s.lamps.forEach((l, i) => {
      const d = drop(i)
      ctx.save()
      ctx.translate(hang(i), s.base)
      ctx.rotate(-l.a)
      ctx.lineWidth = 2
      for (let k = 0; k < d; k += 7) {
        ctx.strokeStyle = (k / 7) % 2 ? 'rgba(90,55,10,.95)' : metalColor
        ctx.beginPath()
        ctx.ellipse(0, k + 3.5, (k / 7) % 2 ? 0.8 : 2.8, 4.6, 0, 0, TAU)
        ctx.stroke()
      }
      ctx.translate(0, d)
      ctx.scale(size / 130, size / 130)
      lantern(ctx, colors[i % colors.length] ?? COLORS[0], colors[(i + 1) % colors.length] ?? COLORS[1], metalColor, min(1.2, l.glow))
      ctx.restore()
    })
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i]
      p.life -= reduced ? 1 : dt
      if (p.life <= 0) {
        s.sparks.splice(i, 1)
        continue
      }
      busy = true
      p.vy += 150 * dt
      p.x += (p.vx + sin(t * 9 + p.vx) * 20) * dt
      p.y += p.vy * dt
      ctx.fillStyle = `rgba(255,220,120,${min(1, p.life * 2)})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.8, 0, TAU)
      ctx.fill()
    }
    return reduced ? false : busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, (x, y) => find(x, y) >= 0, enabled)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      s.kick = clamp((window.scrollY - last) * 0.012, -0.5, 0.5)
      last = window.scrollY
      wake()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <AnticHost canvasRef={ref} bleed={[0, 0, chain + size + REACH, 0]} className={className} style={style}>
      {children}
      {enabled &&
        on.map((is, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={is}
            aria-label={`Lantern ${i + 1}`}
            onClick={() => light(i)}
            style={{ position: 'absolute', left: `calc(${((i + 0.5) / count) * 100}% - ${size * 0.28}px)`, top: `calc(100% + ${drop(i)}px)`, width: size * 0.56, height: size, border: 0, borderRadius: 12, background: 'none', pointerEvents: 'none' }}
          />
        ))}
    </AnticHost>
  )
}

/** The pattern the glass throws on what is behind it. */
function rays(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, size: number, c1: string, c2: string, k: number, h: number) {
  const far = size * 1.75
  ctx.save()
  ctx.translate(x, y)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, far)
  g.addColorStop(0, 'rgba(255,214,130,.5)')
  g.addColorStop(0.35, 'rgba(255,190,90,.17)')
  g.addColorStop(1, 'rgba(255,170,60,0)')
  ctx.globalAlpha = min(1, k)
  ctx.fillStyle = g
  ctx.fillRect(-far, -far, far * 2, min(far * 2, h - y + far))
  // it turns with the swing
  ctx.rotate(-a * 1.6)
  for (let ring = 0; ring < 3; ring++) {
    const n = 12
    const r = size * (0.68 + ring * 0.36)
    const z = size * (0.075 + ring * 0.036)
    for (let i = 0; i < n; i++) {
      const b = ((i + (ring % 2) / 2) * TAU) / n
      ctx.save()
      ctx.rotate(b)
      ctx.translate(r, 0)
      ctx.globalAlpha = min(1, k) * (0.62 - ring * 0.17)
      ctx.fillStyle = (i + ring) % 2 ? c1 : c2
      ctx.beginPath()
      if (ring === 1) {
        for (let j = 0; j < 16; j++) {
          const q = (j * PI) / 8
          const d = z * (j % 2 ? 0.55 : 1.1)
          ctx.lineTo(cos(q) * d, sin(q) * d)
        }
      } else {
        // long diamonds, stretched away from the light
        ctx.moveTo(-z * 1.5, 0)
        ctx.lineTo(0, -z * 0.8)
        ctx.lineTo(z * 2, 0)
        ctx.lineTo(0, z * 0.8)
      }
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
}

/** One lantern, 130 units tall, hanging from the origin. */
function lantern(ctx: CanvasRenderingContext2D, c1: string, c2: string, metal: string, lit: number) {
  const brass = (path: () => void) => {
    ctx.beginPath()
    path()
    ctx.fillStyle = metal
    ctx.fill()
    const g = ctx.createLinearGradient(-32, 0, 32, 0)
    g.addColorStop(0, 'rgba(50,20,0,.6)')
    g.addColorStop(0.3, 'rgba(255,250,220,.6)')
    g.addColorStop(0.52, 'rgba(255,240,200,0)')
    g.addColorStop(1, 'rgba(50,20,0,.65)')
    ctx.fillStyle = g
    ctx.fill()
  }
  ctx.strokeStyle = metal
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.arc(0, 5, 5, 0, TAU)
  ctx.stroke()
  brass(() => ctx.arc(0, 13, 3.6, 0, TAU))
  // onion dome
  brass(() => {
    ctx.moveTo(0, 13)
    ctx.bezierCurveTo(4, 24, 27, 23, 23, 40)
    ctx.lineTo(-23, 40)
    ctx.bezierCurveTo(-27, 23, -4, 24, 0, 13)
  })
  ctx.strokeStyle = 'rgba(70,30,0,.35)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const k of [-13, -5, 5, 13]) {
    ctx.moveTo(0, 16)
    ctx.quadraticCurveTo(k * 1.7, 26, k, 40)
  }
  ctx.stroke()

  // three panes: the front, and one turned away on either side
  const panes: [number, number, number, number, string][] = [
    [-30, -14, -25, -12, c2],
    [-14, 14, -12, 12, c1],
    [14, 30, 12, 25, c2],
  ]
  for (const [x0, x1, b0, b1, c] of panes) {
    ctx.beginPath()
    ctx.moveTo(x0, 45)
    ctx.lineTo(x1, 45)
    ctx.lineTo(b1, 106)
    ctx.lineTo(b0, 106)
    ctx.closePath()
    ctx.fillStyle = c
    ctx.fill()
    ctx.fillStyle = `rgba(8,4,20,${0.5 - min(1, lit) * 0.5})`
    ctx.fill()
  }
  if (lit > 0.01) {
    const g = ctx.createRadialGradient(0, 80, 0, 0, 78, 40)
    g.addColorStop(0, 'rgba(255,255,225,1)')
    g.addColorStop(0.3, 'rgba(255,232,140,.75)')
    g.addColorStop(1, 'rgba(255,190,80,0)')
    ctx.globalAlpha = min(1, lit)
    ctx.fillStyle = g
    ctx.fillRect(-30, 45, 60, 61)
    ctx.globalAlpha = 1
  }
  // cut-metal lattice over the glass
  ctx.strokeStyle = metal
  ctx.lineWidth = 2
  ctx.beginPath()
  for (const [x, sx] of [[0, 1], [-20.5, 0.5], [20.5, 0.5]]) {
    for (let j = 0; j <= 16; j++) {
      const q = (j * PI) / 8
      const d = j % 2 ? 5.4 : 11
      const p = [x + cos(q) * d * sx, 75 + sin(q) * d] as const
      if (j) ctx.lineTo(...p)
      else ctx.moveTo(...p)
    }
    ctx.moveTo(x, 47)
    ctx.lineTo(x, 64)
    ctx.moveTo(x, 86)
    ctx.lineTo(x, 105)
  }
  ctx.stroke()
  ctx.lineWidth = 3
  ctx.beginPath()
  for (const [a, b] of [[-30, -25], [-14, -12], [14, 12], [30, 25]]) {
    ctx.moveTo(a, 44)
    ctx.lineTo(b, 107)
  }
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.3)'
  ctx.beginPath()
  ctx.moveTo(-10, 48)
  ctx.lineTo(-5, 48)
  ctx.lineTo(-6, 102)
  ctx.lineTo(-9.5, 102)
  ctx.fill()
  brass(() => ctx.roundRect(-34, 39, 68, 7, 3))
  brass(() => ctx.roundRect(-29, 105, 58, 7, 3))
  brass(() => {
    ctx.moveTo(-21, 112)
    ctx.quadraticCurveTo(-10, 123, 0, 124)
    ctx.quadraticCurveTo(10, 123, 21, 112)
  })
  brass(() => ctx.arc(0, 126, 3.6, 0, TAU))
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) window.removeEventListener(type, on)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
