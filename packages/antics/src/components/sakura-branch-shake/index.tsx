import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SakuraBranchShakeProps extends AnticProps {
  /** The card the branch grows behind. */
  children?: ReactNode
  /** Which top corner it grows from. Default `"right"`. */
  corner?: 'left' | 'right'
  /** Petal colour. Default `"#ffb7d0"`. */
  color?: string
  /** Bark colour. Default `"#5b3a33"`. */
  bark?: string
  /** How many blossoms it carries. Default 54. */
  blossoms?: number
  /** Length of the branch in px. Default 270. */
  reach?: number
  /** Seconds a bare branch takes to flower again. Default 6. */
  regrow?: number
  className?: string
  style?: CSSProperties
}

interface Blossom {
  node: number // where on the limb its twig starts
  side: number
  along: number // px along the twig
  off: number
  r: number
  a: number
  g: number // 0 bare, 0.5 bud, 1 open
  wait: number
  x: number
  y: number
}
interface Petal { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; life: number; lies: boolean }

const TOP = 165
const SIDE = 40
const BELOW = 50
const N = 11 // joints in the limb
const MAX_PETALS = 280
const { sin, cos, abs, min, max, hypot, atan2 } = Math

/**
 * A cherry branch in flower reaches out from behind a card. Grab it and shake:
 * the wood bends and whips, the petals come off in a blizzard, and then it buds again.
 */
export function SakuraBranchShake({
  children,
  corner = 'right',
  color = '#ffb7d0',
  bark = '#5b3a33',
  blossoms = 54,
  reach = 270,
  regrow = 6,
  className,
  style,
  ...schedule
}: SakuraBranchShakeProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: new Float64Array(N + 1),
    y: new Float64Array(N + 1),
    vx: new Float64Array(N + 1), // node speeds
    vy: new Float64Array(N + 1),
    bend: new Float64Array(N),
    turn: new Float64Array(N),
    list: [] as Blossom[],
    petals: [] as Petal[],
    held: false,
    node: 0,
    gx: 0,
    gy: 0,
    moved: 0,
    len: 0,
    key: '',
    ox: new Float64Array(N + 1), // where the nodes were last frame
    oy: new Float64Array(N + 1),
  }).current
  const dir = corner === 'left' ? 1 : -1

  /** Rest direction of joint i: up out of the corner, then arching over. */
  const rest = (i: number) => -1.45 + 1.62 * (i / N) ** 0.72 + (i % 2 ? 0.13 : -0.13)
  const pose = () => {
    const seg = s.len / N
    let a = 0
    for (let i = 0; i < N; i++) {
      a += s.bend[i]
      const q = rest(i) + a
      s.x[i + 1] = s.x[i] + cos(q) * seg * dir
      s.y[i + 1] = s.y[i] + sin(q) * seg
    }
  }
  const nearest = (x: number, y: number) => {
    let best = -1
    let d = 24
    for (const b of s.list) {
      const e = hypot(b.x - x, b.y - y)
      if (e < d) [d, best] = [e, max(2, b.node)]
    }
    for (let i = 1; i <= N; i++) {
      const e = hypot(s.x[i] - x, s.y[i] - y)
      if (e < d && s.y[i] < TOP + 4) [d, best] = [e, i]
    }
    return best
  }
  const hit = (x: number, y: number) => nearest(x, y) > 0
  const grab = (x: number, y: number) => {
    const n = nearest(x, y)
    if (n < 0) return false
    s.held = true
    s.node = n
    s.gx = s.x[n] - x
    s.gy = s.y[n] - y
    s.moved = 0
    return true
  }

  const shed = (b: Blossom, i: number) => {
    b.g = 0
    b.wait = 1.1 + rand(0, regrow * 0.55)
    for (let k = 0; k < 6 && s.petals.length < MAX_PETALS; k++) {
      s.petals.push({ x: b.x + rand(-6, 6), y: b.y + rand(-6, 6), vx: s.vx[i] * 0.45 + rand(-120, 120), vy: s.vy[i] * 0.35 + rand(-150, 30), a: rand(0, TAU), va: rand(-6, 6), r: rand(6, 10), life: rand(3, 6.5), lies: false })
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const len = min(reach, w - SIDE * 2 - 10)
    const key = `${len} ${corner} ${w}`
    if (s.key !== key) {
      s.key = key
      s.len = len
      s.x[0] = corner === 'left' ? SIDE + 16 : w - SIDE - 16
      s.y[0] = TOP + 34
      s.bend.fill(0)
      s.turn.fill(0)
      pose()
      s.ox.set(s.x)
      s.oy.set(s.y)
    }
    const want = clamp(Math.round(blossoms), 0, 80)
    s.list.length = min(s.list.length, want)
    while (s.list.length < want) {
      const i = s.list.length
      const node = 2 + ((i * 7) % (N - 1))
      s.list.push({ node, side: i % 2 ? 1 : -1, along: rand(4, node > 8 ? 24 : 58), off: rand(-9, 9), r: rand(8.5, 12.5), a: rand(0, TAU), g: rand(0.45, 1), wait: 0, x: 0, y: 0 })
    }

    if (!pointer.down && s.held) {
      s.held = false
      if (s.moved < 8) for (let i = 0; i < N; i++) s.turn[i] += (i % 2 ? 5 : 3.4) * (reduced ? 0 : 1) // a tap jolts it
      if (s.moved < 8 || reduced) for (const b of s.list) if (b.g > 0.6 && (reduced || rand() < 0.35)) shed(b, b.node)
    }
    let busy = 0
    if (s.held) {
      s.moved += hypot(pointer.vx, pointer.vy) * dt
      const px = clamp(pointer.x + s.gx, 8, w - 8)
      const py = clamp(pointer.y + s.gy, 12, h)
      for (let it = 0; it < 5; it++) {
        for (let i = s.node - 1; i >= 0; i--) {
          const d = atan2(py - s.y[i], (px - s.x[i]) * dir) - atan2(s.y[s.node] - s.y[i], (s.x[s.node] - s.x[i]) * dir)
          const e = atan2(sin(d), cos(d))
          s.turn[i] = 0
          s.bend[i] = clamp(s.bend[i] + e * 0.22, -0.34, 0.34)
          pose()
        }
      }
    }
    const steps = max(1, Math.ceil(dt / 0.008))
    const q = dt / steps
    for (let k = 0; k < steps && !reduced; k++) {
      for (let i = s.held ? s.node : 0; i < N; i++) {
        // stiff near the trunk, whippy at the tip
        const force = -s.bend[i] * (520 - i * 24) - s.turn[i] * 7 + (i ? (s.bend[i - 1] - s.bend[i]) * 160 : 0)
        s.turn[i] += force * q
        s.bend[i] = clamp(s.bend[i] + s.turn[i] * q, -0.5, 0.5)
      }
    }
    // brushing past nudges it
    if (!s.held && !reduced && pointer.inside) {
      const n = nearest(pointer.x, pointer.y)
      if (n > 0) for (let i = 0; i < n; i++) s.turn[i] += clamp((pointer.vy - pointer.vx * 0.3 * dir) * dir, -600, 600) * dt * 0.05
    }
    if (reduced && !s.held) s.bend.fill(0)
    pose()
    for (let i = 0; i <= N; i++) {
      // speed over the whole frame, so shaking by hand counts too
      s.vx[i] = dt ? (s.x[i] - s.ox[i]) / dt : 0
      s.vy[i] = dt ? (s.y[i] - s.oy[i]) / dt : 0
      s.ox[i] = s.x[i]
      s.oy[i] = s.y[i]
      busy = max(busy, abs(s.vx[i]) + abs(s.vy[i]))
    }

    const tip = hypot(s.vx[N], s.vy[N])
    for (const b of s.list) {
      // twigs trail behind the wood they grow from
      const i = b.node
      const a = atan2(s.y[i] - s.y[i - 1], (s.x[i] - s.x[i - 1]) * dir) + b.side * 0.85
      const lag = clamp((s.vy[i] - s.vx[i]) * 0.0006, -0.6, 0.6)
      b.x = s.x[i] + cos(a - lag) * b.along * dir + b.off * 0.6
      b.y = s.y[i] + sin(a - lag) * b.along + b.off
      const v = max(hypot(s.vx[i], s.vy[i]), tip * 0.6)
      if (b.g > 0.6 && !reduced && rand() < clamp((v - 260) / 700, 0, 1) * dt * 9) shed(b, i)
      if (b.wait > 0) b.wait -= reduced ? 9 : dt
      else if (b.g < 1) b.g = reduced ? 1 : min(1, b.g + (dt / max(0.5, regrow)) * 2.4)
      if (b.g < 1 || b.wait > 0) busy = 99
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.save()
    // everything but the card, so the branch comes from behind it
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.roundRect(SIDE, TOP, w - SIDE * 2, h - TOP - BELOW, 12)
    ctx.clip('evenodd')
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? 'rgba(255,225,205,.3)' : bark
      for (const b of s.list) {
        ctx.lineWidth = pass ? 0.7 : 2.6
        ctx.beginPath()
        ctx.moveTo(s.x[b.node], s.y[b.node] - pass)
        ctx.quadraticCurveTo((s.x[b.node] + b.x) / 2 + 4, (s.y[b.node] + b.y) / 2 - 3 - pass, b.x, b.y - pass)
        ctx.stroke()
      }
      for (let i = 0; i < N; i++) {
        ctx.lineWidth = (13 - i * 0.98) * (pass ? 0.28 : 1)
        ctx.beginPath()
        ctx.moveTo(s.x[i], s.y[i] - pass * (3 - i * 0.2))
        ctx.lineTo(s.x[i + 1], s.y[i + 1] - pass * (3 - i * 0.2))
        ctx.stroke()
      }
    }
    for (const b of s.list) if (b.g > 0) flower(ctx, b)
    ctx.restore()

    for (const p of s.petals) {
      p.life -= dt
      if (!p.lies) {
        p.vx += (-p.vx * 1.6 + cos(t * 2.4 + p.a) * 60) * dt
        p.vy += (62 + sin(t * 3 + p.a) * 34 - p.vy) * 1.9 * dt
        const y = p.y
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.a += p.va * dt
        if (y < TOP - 1 && p.y >= TOP - 1 && p.x > SIDE + 6 && p.x < w - SIDE - 6 && p.r > 8) {
          p.lies = true
          p.y = TOP - 1.5
        }
      }
      ctx.save()
      ctx.globalAlpha = clamp(p.life, 0, 1) * clamp((h - p.y) / 24, 0, 1)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.lies ? sin(p.a) * 0.3 + 1.57 : p.a)
      ctx.scale(p.lies ? 0.4 : 0.35 + 0.65 * abs(cos(p.a * 1.3 + t)), 1)
      ctx.translate(0, p.r * 0.5)
      petal(ctx, p.r)
      ctx.restore()
    }
    // melt away towards the top edge of the canvas instead of being cut off
    const g = ctx.createLinearGradient(0, 0, 0, 22)
    g.addColorStop(0, '#000')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, 22)
    ctx.globalCompositeOperation = 'source-over'
    s.petals = reduced ? [] : s.petals.filter((p) => p.life > 0)
    return !reduced && (s.held || s.petals.length > 0 || busy > 3 || (hot && hypot(pointer.vx, pointer.vy) > 5))
  }

  const petal = (ctx: CanvasRenderingContext2D, r: number) => {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-r * 0.75, -r * 0.35, -r * 0.62, -r * 1.15, -r * 0.2, -r * 1.12)
    ctx.lineTo(0, -r * 0.94)
    ctx.lineTo(r * 0.2, -r * 1.12)
    ctx.bezierCurveTo(r * 0.62, -r * 1.15, r * 0.75, -r * 0.35, 0, 0)
    ctx.fillStyle = color
    ctx.fill()
    const g = ctx.createLinearGradient(0, 0, 0, -r)
    g.addColorStop(0, 'rgba(214,40,100,.5)')
    g.addColorStop(0.45, 'rgba(255,255,255,.1)')
    g.addColorStop(1, 'rgba(255,255,255,.55)')
    ctx.fillStyle = g
    ctx.fill()
  }

  const flower = (ctx: CanvasRenderingContext2D, b: Blossom) => {
    const open = clamp(b.g * 2 - 1, 0, 1)
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.rotate(b.a)
    const r = b.r * (0.35 + 0.65 * open) * min(1, b.g * 2.5)
    if (open < 0.12) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.6, r * 0.75, r * 1.05, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = 'rgba(200,30,90,.4)'
      ctx.fill()
      ctx.fillStyle = bark
      ctx.beginPath()
      ctx.arc(0, r * 0.3, r * 0.45, 0, TAU)
      ctx.fill()
    } else {
      for (let k = 0; k < 5; k++) {
        ctx.save()
        ctx.rotate((k * TAU) / 5)
        ctx.scale(0.4 + 0.75 * open, 1)
        petal(ctx, r)
        ctx.restore()
      }
      ctx.strokeStyle = '#c9285f'
      ctx.fillStyle = '#ffe08a'
      ctx.lineWidth = 0.7
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5 + 0.6
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(cos(a) * r * 0.4, sin(a) * r * 0.4)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(cos(a) * r * 0.42, sin(a) * r * 0.42, 1.1, 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a press only belongs to the toy when it lands on it; everything else passes through
  const press = useRef(grab)
  press.current = grab
  useEffect(() => {
    const c = ref.current
    if (!c || !enabled) return
    const start = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'changedTouches' in e ? e.changedTouches[0] : e
      const r = c.getBoundingClientRect()
      if (('button' in e && e.button) || !press.current(p.clientX - r.left, p.clientY - r.top)) return
      e.preventDefault()
      wake()
    }
    window.addEventListener('mousedown', start)
    window.addEventListener('touchstart', start, { passive: false })
    return () => {
      window.removeEventListener('mousedown', start)
      window.removeEventListener('touchstart', start)
      c.style.pointerEvents = 'none'
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
