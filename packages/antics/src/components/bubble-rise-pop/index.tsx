import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface BubbleRisePopProps extends AnticProps {
  /** The area the bubbles rise through. */
  children?: ReactNode
  /** Which elements inside block the bubbles, as a CSS selector. */
  selector?: string
  /** Bubbles per second. Default 1.6. */
  rate?: number
  /** Radius of an ordinary bubble in px. Default 17. */
  size?: number
  /** Radius at which a bubble you blow bursts, in px. Default 72. */
  maxSize?: number
  /** Rising speed in px per second. Default 75. */
  speed?: number
  /** Colours that swim in the film. */
  filmColors?: string[]
  /** Called for every bubble the user pops. */
  onPop?: () => void
  className?: string
  style?: CSSProperties
}

interface Bubble {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Phase of the wobble, and how squashed it is against something. */
  t: number
  flat: number
}
interface Burst {
  x: number
  y: number
  r: number
  age: number
}

const { min, max, abs, hypot, sin, cos, PI } = Math
const MAX = 44
const FILM = ['#7df9ff', '#ff9df5', '#ffe98a', '#9d8bff']
const EDGE = 50 // how far above the area bubbles may drift before they fade

/**
 * Soap bubbles rise through the area you wrap. They get caught under buttons
 * and cards, slide along the underside and slip out at the end. Click to pop
 * them, or press an empty spot and hold to blow a big one: hold too long and
 * it bursts into a crowd of little ones.
 */
export function BubbleRisePop({
  children,
  selector = 'button, input, img, [data-solid]',
  rate = 1.6,
  size = 17,
  maxSize = 72,
  speed = 75,
  filmColors = FILM,
  onPop,
  className,
  style,
  ...schedule
}: BubbleRisePopProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    list: [] as Bubble[],
    bursts: [] as Burst[],
    blocks: [] as { l: number; t: number; r: number; b: number }[],
    look: 0,
    spawn: 0.6,
    /** The one being blown. */
    blow: null as Bubble | null,
    was: false,
    wiped: false,
    lx: 0,
    ly: 0,
    sprite: null as HTMLCanvasElement | null,
    tint: '',
    w: 0,
  }).current

  const make = (x: number, y: number, r: number): Bubble => ({ x, y, vx: rand(-12, 12), vy: -speed * 0.6, r, t: rand(0, 9), flat: 0 })
  const pop = (b: Bubble) => {
    s.list = s.list.filter((o) => o !== b)
    s.bursts.push({ x: b.x, y: b.y, r: b.r, age: 0 })
    if (s.bursts.length > 16) s.bursts.shift()
  }
  const solid = (x: number, y: number) => s.blocks.some((o) => x > o.l && x < o.r && y > o.t && y < o.b)

  const draw = ({ ctx, w, h, dt, pointer: p, reduced, readColor }: Frame) => {
    if (w < 40) return false
    const rim = filmColors.map(readColor)
    const tint = rim.join()
    if (s.tint !== tint || !s.sprite) {
      s.tint = tint
      s.sprite = film(rim.length ? rim : FILM)
    }
    if (s.w !== w) {
      s.w = w
      s.look = 0
      if (!s.list.length) for (let i = 0; i < 9; i++) s.list.push(make(rand(20, w - 20), rand(h * 0.35, h - 10), size * rand(0.5, 1.15)))
    }
    /* the layout can change, so look again a few times a second */
    if ((s.look -= dt) <= 0 && host.current) {
      s.look = 0.4
      const o = ctx.canvas.getBoundingClientRect()
      s.blocks = [...host.current.querySelectorAll(selector)].slice(0, 24).map((el) => {
        const r = el.getBoundingClientRect()
        return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }
      })
    }

    /* press: pop what is there, or start to blow a new one */
    if (p.down && !s.was) s.wiped = false
    if (p.down && p.inside) {
      const mx = p.x - s.lx
      const my = p.y - s.ly
      const l2 = s.was ? mx * mx + my * my : 0
      if (!s.blow) {
        for (const b of s.list) {
          const u = l2 ? clamp(((b.x - s.lx) * mx + (b.y - s.ly) * my) / l2, 0, 1) : 1
          if (hypot(b.x - s.lx - mx * u, b.y - s.ly - my * u) > b.r + 4) continue
          pop(b)
          s.wiped = true
          onPop?.()
        }
      }
      if (!s.was && !s.wiped && !solid(p.x, p.y) && p.y > EDGE) s.blow = make(p.x, p.y, 5)
    }
    s.was = p.down
    s.lx = p.x
    s.ly = p.y
    const blow = s.blow
    if (blow) {
      blow.r += (reduced ? 30 : (maxSize - 5) * 0.6 * dt)
      blow.t += dt * (3 + (blow.r / maxSize) * 14)
      blow.x += (p.x - blow.x) * min(1, dt * 16)
      blow.y += (p.y - blow.y) * min(1, dt * 16)
      if (!p.down) {
        blow.vx = clamp(p.vx * 0.3, -260, 260)
        blow.vy = clamp(p.vy * 0.3, -260, 200)
        s.list.push(blow)
        s.blow = null
      } else if (blow.r >= maxSize) {
        // too much puff
        s.blow = null
        s.bursts.push({ x: blow.x, y: blow.y, r: blow.r, age: 0 })
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2
          const b = make(blow.x + cos(a) * blow.r * 0.7, blow.y + sin(a) * blow.r * 0.7, size * rand(0.4, 0.9))
          b.vx = cos(a) * rand(120, 300)
          b.vy = sin(a) * rand(120, 300)
          s.list.push(b)
        }
      }
    }
    while (s.list.length > MAX) s.list.shift()

    if (!reduced) {
      s.spawn += dt * rate
      if (s.spawn > 1) {
        s.spawn = 0
        if (s.list.length < MAX - 14) {
          const r = size * rand(0.5, 1.2)
          s.list.push(make(rand(r, w - r), h + r, r))
        }
      }
      for (const b of s.list) {
        b.t += dt
        const near = p.inside && !p.down ? hypot(b.x - p.x, b.y - p.y) : 1e3
        if (near < b.r + 26) b.vx += clamp(p.vx, -900, 900) * dt * 1.6 // the breath of a passing cursor
        b.vy += (-speed * (0.75 + 9 / (b.r + 9)) - b.vy) * min(1, dt * 2.4)
        b.vx += (sin(b.t * 1.7) * 16 - b.vx) * min(1, dt * 1.6)
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (b.x < b.r || b.x > w - b.r) {
          b.x = clamp(b.x, b.r, max(b.r, w - b.r))
          b.vx *= -0.6
        }
        let press = 0
        for (const o of s.blocks) {
          const cx = clamp(b.x, o.l, o.r)
          const cy = clamp(b.y, o.t, o.b)
          const dx = b.x - cx
          const dy = b.y - cy
          const d = hypot(dx, dy)
          if (d >= b.r) continue
          if (d < 0.01) {
            // the layout moved over it: out through the bottom
            b.y = o.b + b.r
            continue
          }
          b.x += (dx / d) * (b.r - d)
          b.y += (dy / d) * (b.r - d)
          if (dy > 0) {
            // caught underneath: slide towards the nearer end
            press = 1
            b.vy = max(b.vy, -8)
            const way = b.x < (o.l + o.r) / 2 ? (o.l < b.r * 1.4 ? 1 : -1) : o.r > w - b.r * 1.4 ? -1 : 1
            b.vx += (way * speed * 0.62 - b.vx) * min(1, dt * 3)
          }
        }
        b.flat += (press - b.flat) * min(1, dt * 9)
      }
      for (let i = 0; i < s.list.length; i++) {
        for (let j = i + 1; j < s.list.length; j++) {
          const [a, b] = [s.list[i], s.list[j]]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const reach = a.r + b.r
          if (abs(dx) > reach || abs(dy) > reach) continue
          const d = hypot(dx, dy) || 1
          if (d >= reach) continue
          const k = ((reach - d) / d) * 0.12
          a.x -= dx * k
          a.y -= dy * k
          b.x += dx * k
          b.y += dy * k
        }
      }
      s.list = s.list.filter((b) => b.y > -b.r)
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    const sprite = s.sprite
    for (const b of blow && s.blow ? [...s.list, blow] : s.list) {
      const wob = reduced ? 0 : sin(b.t * 5) * 0.035 * (1 + b.r / 60)
      const sx = 1 + wob + b.flat * 0.1
      const sy = 1 - wob - b.flat * 0.13
      ctx.save()
      ctx.globalAlpha = clamp((b.y + b.r) / EDGE, 0, 1)
      ctx.translate(b.x, b.y - b.flat * b.r * 0.12)
      ctx.scale(sx, sy)
      ctx.save()
      ctx.rotate(sin(b.t * 0.6 + b.r) * 0.5)
      ctx.drawImage(sprite, -b.r * 1.02, -b.r * 1.02, b.r * 2.04, b.r * 2.04)
      ctx.restore()
      // window reflections stay upright
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      ctx.beginPath()
      ctx.ellipse(-b.r * 0.46, -b.r * 0.48, b.r * 0.2, b.r * 0.1, -0.8, 0, 7)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(b.r * 0.5, b.r * 0.5, b.r * 0.055, 0, 7)
      ctx.fill()
      ctx.restore()
    }
    ctx.lineCap = 'round'
    s.bursts = s.bursts.filter((o) => {
      if (reduced) return false
      o.age += dt
      const u = o.age / (0.22 + o.r * 0.003)
      if (u >= 1) return false
      const e = 1 - (1 - u) ** 3
      ctx.globalAlpha = 1 - u
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2.4 * (1 - u) + 0.3
      ctx.beginPath()
      ctx.arc(o.x, o.y, o.r * (1 + e * 0.35), 0, 7)
      ctx.stroke()
      const n = 8 + ((o.r / 8) | 0)
      ctx.lineWidth = 2.6
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + o.r
        const r = o.r * (0.9 + e * 0.9)
        ctx.strokeStyle = filmColors[i % (filmColors.length || 1)] ?? FILM[0]
        ctx.beginPath()
        ctx.moveTo(o.x + cos(a) * r, o.y + sin(a) * r + e * e * 14)
        ctx.lineTo(o.x + cos(a) * (r + 5 * (1 - u)), o.y + sin(a) * (r + 5 * (1 - u)) + e * e * 14)
        ctx.stroke()
      }
      return true
    })
    ctx.globalAlpha = 1
    return !reduced && (rate > 0 || !!s.blow || s.list.length + s.bursts.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // A press on a bubble only pops it: it must not select the text behind it or scroll.
  useEffect(() => {
    if (!enabled) return
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const q = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = q.clientX - r.left
      const y = q.clientY - r.top
      if (s.list.some((b) => hypot(b.x - x, b.y - y) < b.r + 4) || ('button' in e && x > 0 && x < r.width && y > 0 && y < r.height && !solid(x, y))) e.preventDefault()
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[EDGE, 0, 0, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** A soap film: almost clear inside, coloured towards the rim. Drawn once per set of colours. */
function film(colors: string[]) {
  const c = document.createElement('canvas')
  c.width = c.height = 200
  const x = c.getContext('2d')!
  x.translate(100, 100)
  const n = colors.length * 2
  const swirl = x.createConicGradient(0.6, 0, 0)
  for (let i = 0; i <= n; i++) swirl.addColorStop(i / n, colors[i % colors.length])
  x.fillStyle = x.strokeStyle = swirl
  x.beginPath()
  x.arc(0, 0, 97, 0, 7)
  x.fill()
  // hollow it out, so the colour gathers at the rim
  x.globalCompositeOperation = 'destination-in'
  const g = x.createRadialGradient(-14, -14, 10, 0, 0, 98)
  g.addColorStop(0, 'rgba(0,0,0,.05)')
  g.addColorStop(0.6, 'rgba(0,0,0,.13)')
  g.addColorStop(0.86, 'rgba(0,0,0,.42)')
  g.addColorStop(1, 'rgba(0,0,0,.95)')
  x.fillStyle = g
  x.fillRect(-100, -100, 200, 200)
  x.globalCompositeOperation = 'source-over'
  x.strokeStyle = 'rgba(255,255,255,.55)'
  x.lineWidth = 2.5
  x.beginPath()
  x.arc(0, 0, 95, 0, 7)
  x.stroke()
  x.lineWidth = 7
  x.lineCap = 'round'
  x.beginPath()
  x.arc(0, 0, 82, 0.35, 1.25)
  x.stroke()
  return c
}
