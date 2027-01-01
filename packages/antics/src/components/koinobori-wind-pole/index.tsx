import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface KoinoboriWindPoleProps extends AnticProps {
  /** The card or bar the pole stands on. */
  children?: ReactNode
  /** One carp for each colour, top to bottom, up to four. */
  carpColors?: string[]
  /** Colour of the pinwheel and the ball on the pole. Default `"#ffd24a"`. */
  trim?: string
  /** Length of the top carp in px; the others are shorter. Default 210. */
  length?: number
  /** The wind that always blows, 0 to 1. Default 0.6. */
  breeze?: number
  /** Seconds a loose carp swims about before it comes home. Default 5. */
  freeTime?: number
  className?: string
  style?: CSSProperties
}

const TOP = 214
const SIDE = 24
const BELOW = 40
const K = 13 // joints in a carp
interface Carp {
  x: Float64Array; y: Float64Array; px: Float64Array; py: Float64Array
  seg: number
  free: number // seconds loose, 0 when tied to the pole
  a: number // swimming direction
  fill: number // how full of wind
}
const { sin, cos, abs, min, max, hypot, atan2, ceil, PI } = Math

/**
 * Carp streamers fly from a pole on your card. Scroll or wave the cursor and they fill with
 * wind. Pull one hard and it comes off the pole, swims a lap in the open air and returns.
 */
export function KoinoboriWindPole({
  children,
  carpColors = ['#2b3350', '#e8343f', '#2f8fe8'],
  trim = '#ffd24a',
  length = 210,
  breeze = 0.6,
  freeTime = 5,
  className,
  style,
  ...schedule
}: KoinoboriWindPoleProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    carp: [] as Carp[],
    held: false,
    who: 0, node: 0,
    wind: 1.2,
    wheel: 0,
    awake: 9,
    t: 0,
    key: '',
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number }[],
  }).current
  const poleX = SIDE + 30
  const tieY = (i: number, n: number) => 48 + i * min(52, 150 / max(1, n - 0.4))
  /** Half the width of the cloth, from mouth to tail. */
  const girth = (u: number, size: number) => size * (u < 0.12 ? 0.8 + u * 1.7 : u < 0.8 ? 1 - ((u - 0.12) / 0.68) ** 1.6 * 0.66 : 0.34 + ((u - 0.8) / 0.2) * 0.62)

  const find = (x: number, y: number) => {
    let best = [-1, 0]
    let d = 26
    s.carp.forEach((c, j) => {
      for (let i = 0; i < K; i++) {
        const e = hypot(x - c.x[i], y - c.y[i])
        if (e < d) [d, best] = [e, [j, i]]
      }
    })
    return best
  }
  const hit = (x: number, y: number) => find(x, y)[0] >= 0
  const grab = (x: number, y: number) => {
    const [j, i] = find(x, y)
    if (j < 0) return false
    s.held = true
    s.who = j
    s.node = max(1, i)
    s.awake = 9
    return true
  }
  const puff = (x: number, y: number, n: number) => {
    for (let i = 0; i < n; i++) s.bits.push({ x, y, vx: rand(-150, 150), vy: rand(-150, 90), r: rand(2, 5), life: rand(0.4, 0.8) })
    s.bits.splice(0, s.bits.length - 60)
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const list = carpColors.slice(0, 4)
    const n = list.length
    const key = `${n} ${length} ${w}`
    if (s.key !== key) {
      s.key = key
      s.held = false
      s.carp = list.map((_, j) => {
        const seg = (min(length, w - poleX - 40) * (1 - j * 0.13)) / (K - 1)
        const x = Float64Array.from({ length: K }, (_, i) => poleX + 16 + i * seg * 0.96)
        const y = Float64Array.from({ length: K }, (_, i) => tieY(j, n) + i * 1.2 + sin(i * 0.75 + j) * 5)
        return { x, y, px: x.slice(), py: y.slice(), seg, free: 0, a: 0, fill: 1 }
      })
    }
    if (!pointer.down) s.held = false
    const speed = pointer.inside ? hypot(pointer.vx, pointer.vy) : 0
    if (speed > 40) {
      s.awake = 9
      s.wind = min(2, s.wind + speed * dt * 0.0011)
    }
    if (!reduced) {
      s.awake -= dt
      s.t += dt * (2.2 + s.wind * 3.4)
      s.wheel += dt * (1 + s.wind * 8) * clamp(s.awake, 0, 1)
      s.wind += (breeze - s.wind) * min(1, dt * 0.7)
    }

    let loose = false
    s.carp.forEach((c, j) => {
      const tie = [poleX + 16, tieY(j, n)]
      const mine = s.held && s.who === j
      const { x, y, px, py } = c
      if (c.free && !mine) {
        loose = true
        c.free += dt
      }
      if (reduced && !mine) {
        // straight back onto the pole
        c.free = 0
        for (let i = 0; i < K; i++) [x[i], y[i]] = [tie[0] + i * c.seg * 0.97, tie[1] + sin(i * 0.75 + j) * 5]
        return
      }
      const steps = reduced ? 2 : max(1, ceil(dt / 0.009))
      const q = reduced ? 0.008 : dt / steps
      c.fill += (clamp(0.55 + s.wind * 0.6 + (c.free ? 1 : 0), 0.4, 1) - c.fill) * min(1, dt * 3)
      for (let k = 0; k < steps && q; k++) {
        const drag = Math.exp(-q * 2.4)
        for (let i = 0; i < K; i++) {
          const vx = clamp((x[i] - px[i]) * drag, -11, 11)
          const vy = clamp((y[i] - py[i]) * drag, -11, 11)
          px[i] = x[i]
          py[i] = y[i]
          // wind along the cloth, a wave running down it, and its own weight
          const u = i / (K - 1)
          const ripple = sin(s.t * 1.7 - i * 0.8 + j * 1.9) * (180 + s.wind * 620) * (0.25 + u)
          const flow = c.free ? 0 : 340 + s.wind * 1500
          x[i] += vx + flow * q * q
          y[i] += vy + ((c.free ? 0 : 300) + (c.free ? ripple * 0.8 : ripple)) * q * q
        }
        if (c.free && !mine) {
          // swimming: big loops first, then home
          const home = c.free > freeTime
          const gx = home ? tie[0] : w * 0.55 + cos(c.free * 1.3 + j) * w * 0.36
          const gy = home ? tie[1] : TOP * 0.62 + sin(c.free * 2.3 + j) * TOP * 0.42
          const off = atan2(gy - y[0], gx - x[0]) - c.a
          c.a += atan2(sin(off), cos(off)) * min(1, q * 3.2) + sin(s.t * 1.7 + j) * q * 1.4
          const v = min(360, 150 + hypot(gx - x[0], gy - y[0]) * 2.4)
          x[0] = px[0] + cos(c.a) * v * q
          y[0] = py[0] + sin(c.a) * v * q
          x[0] = clamp(x[0], 40, w - 40)
          y[0] = clamp(y[0], 26, h - 40)
          if (home && hypot(tie[0] - x[0], tie[1] - y[0]) < 16) {
            c.free = 0
            puff(tie[0], tie[1], 8)
          }
        }
        const kx = clamp(pointer.x, 14, w - 14)
        const ky = clamp(pointer.y, 14, h - 14)
        for (let it = 0; it < 12; it++) {
          if (!c.free) [x[0], y[0]] = tie
          if (mine) {
            const e = c.free ? 0.6 : 0.35
            x[s.node] += (kx - x[s.node]) * e
            y[s.node] += (ky - y[s.node]) * e
          }
          // the cloth bends but does not fold up
          for (let i = 0; i < K - 2; i++) {
            const dx = x[i + 2] - x[i]
            const dy = y[i + 2] - y[i]
            const d = hypot(dx, dy) || 1
            const m = (c.seg * 1.86 - d) / d
            if (m <= 0) continue
            x[i + 2] += dx * m * 0.5
            y[i + 2] += dy * m * 0.5
          }
          for (let i = 0; i < K - 1; i++) {
            const dx = x[i + 1] - x[i]
            const dy = y[i + 1] - y[i]
            const d = hypot(dx, dy) || 1
            const m = (d - c.seg) / d
            const a = c.free && !mine ? 0.06 : i ? 0.5 : 0.35
            x[i] += dx * m * a
            y[i] += dy * m * a
            x[i + 1] -= dx * m * (1 - a)
            y[i + 1] -= dy * m * (1 - a)
          }
        }
      }
      if (mine && !c.free && hypot(pointer.x - tie[0], pointer.y - tie[1]) > s.node * c.seg + 46) {
        // off it comes
        c.free = 0.001
        c.a = atan2(pointer.y - tie[1], pointer.x - tie[0])
        s.wind = max(s.wind, 1.3)
        puff(tie[0], tie[1], 16)
      }
      if (mine && c.free) c.a = atan2(y[0] - y[2], x[0] - x[2])
    })

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    pole(ctx)
    // the lowest first, so the big black one flies on top; loose ones over everything
    for (const free of [false, true]) {
      for (let j = n - 1; j >= 0; j--) if (!!s.carp[j].free === free) fish(ctx, s.carp[j], list[j], [poleX, tieY(j, n)], 23 - j * 2.4)
    }
    for (const b of s.bits) {
      b.life -= dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vx *= 1 - 3 * dt
      b.vy *= 1 - 3 * dt
      ctx.globalAlpha = clamp(b.life * 3, 0, 0.9)
      ctx.fillStyle = trim
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return !reduced && (s.held || loose || s.awake > 0 || !!s.bits.length)
  }

  const pole = (ctx: CanvasRenderingContext2D) => {
    const g = ctx.createLinearGradient(poleX - 4, 0, poleX + 4, 0)
    g.addColorStop(0, '#8d94a5')
    g.addColorStop(0.35, '#ffffff')
    g.addColorStop(1, '#6d7486')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.roundRect(poleX - 3.5, 22, 7, TOP - 22, 3)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(poleX - 11, TOP - 8, 22, 8, 3)
    ctx.fill()
    ctx.save()
    ctx.translate(poleX, 22)
    ctx.rotate(s.wheel)
    for (let i = 0; i < 8; i++) {
      ctx.rotate(PI / 4)
      ctx.fillStyle = i % 2 ? trim : '#fff'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(4, -15)
      ctx.quadraticCurveTo(-3, -17, -5, -12)
      ctx.fill()
    }
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.arc(0, 0, 4.5, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  const fish = (ctx: CanvasRenderingContext2D, c: Carp, color: string, tie: number[], size: number) => {
    const { x, y } = c
    // left and right edges of the cloth
    const L: number[][] = []
    const R: number[][] = []
    const at = (i: number) => {
      const a = max(0, i - 1)
      const b = min(K - 1, i + 1)
      const d = hypot(x[b] - x[a], y[b] - y[a]) || 1
      return [(x[b] - x[a]) / d, (y[b] - y[a]) / d]
    }
    for (let i = 0; i < K; i++) {
      const [dx, dy] = at(i)
      const r = girth(i / (K - 1), size) * (0.5 + 0.5 * c.fill)
      L.push([x[i] + dy * r, y[i] - dx * r])
      R.push([x[i] - dy * r, y[i] + dx * r])
    }
    // keep its back up whichever way it swims
    const up = x[4] >= x[0] ? 1 : -1
    const back = up > 0 ? L : R
    const belly = up > 0 ? R : L
    if (!c.free) {
      ctx.strokeStyle = '#e9e2d2'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(L[0][0], L[0][1])
      ctx.lineTo(tie[0], tie[1])
      ctx.lineTo(R[0][0], R[0][1])
      ctx.stroke()
    }
    const smooth = (p: number[][]) => {
      for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2)
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1])
    }
    // fins behind the body
    ctx.fillStyle = color
    for (const [edge, i, k] of [[back, 4, 0.8], [belly, 4, 0.75], [belly, 7, 0.55]] as const) {
      const [ax, ay] = edge[i]
      const [bx, by] = edge[i + 2]
      const ox = (ax - x[i]) * k
      const oy = (ay - y[i]) * k
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.quadraticCurveTo(bx + ox * 0.6, by + oy * 0.6, bx + ox + (bx - ax) * 0.4, by + oy + (by - ay) * 0.4)
      ctx.lineTo(bx, by)
      ctx.fill()
    }
    const [tx, ty] = [x[K - 2], y[K - 2]]
    const body = () => {
      ctx.beginPath()
      ctx.moveTo(L[0][0], L[0][1])
      smooth(L)
      ctx.lineTo(tx, ty) // notch in the tail
      ctx.lineTo(R[K - 1][0], R[K - 1][1])
      smooth([...R].reverse())
      ctx.closePath()
    }
    body()
    ctx.fill()
    ctx.save()
    ctx.clip()
    // pale belly
    ctx.beginPath()
    ctx.moveTo(x[0], y[0])
    for (let i = 1; i < K; i++) ctx.lineTo(x[i] + (belly[i][0] - x[i]) * 0.35, y[i] + (belly[i][1] - y[i]) * 0.35)
    for (let i = K - 1; i >= 0; i--) ctx.lineTo(belly[i][0] * 2 - x[i], belly[i][1] * 2 - y[i])
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    ctx.fill()
    // scales in rows, each row a string of arcs
    ctx.lineWidth = 1.6
    for (let i = 3; i < K - 3; i++) {
      const [dx, dy] = at(i)
      const a = atan2(dy, dx)
      const r = girth(i / (K - 1), size)
      const rows = 4
      ctx.strokeStyle = 'rgba(255,255,255,.75)'
      for (let k = 0; k < rows; k++) {
        const v = ((k + 0.5 + (i % 2) * 0.5) / rows) * 2 - 1
        ctx.beginPath()
        ctx.arc(x[i] + dy * r * v, y[i] - dx * r * v, (r / rows) * 1.05, a + PI / 2, a - PI / 2, true)
        ctx.stroke()
      }
    }
    // rays in the tail
    ctx.strokeStyle = 'rgba(255,255,255,.6)'
    ctx.beginPath()
    for (const e of [L, R]) for (const k of [0.35, 0.75]) {
      ctx.moveTo(x[K - 3], y[K - 3])
      ctx.lineTo(tx + (e[K - 1][0] - tx) * k * 1.3, ty + (e[K - 1][1] - ty) * k * 1.3)
    }
    ctx.stroke()
    // round: dark along both edges, light along the back
    ctx.lineWidth = 9
    ctx.strokeStyle = 'rgba(0,0,30,.2)'
    body()
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.26)'
    ctx.lineWidth = 5
    ctx.beginPath()
    for (let i = 1; i < K - 2; i++) ctx.lineTo(x[i] + (back[i][0] - x[i]) * 0.5, y[i] + (back[i][1] - y[i]) * 0.5)
    ctx.stroke()
    ctx.restore()
    // gill, eye and open mouth
    const [hx, hy] = at(0)
    const r = hypot(L[0][0] - x[0], L[0][1] - y[0])
    ctx.save()
    ctx.translate(x[0], y[0])
    ctx.rotate(atan2(hy, hx))
    ctx.scale(1, up)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.arc(size * 0.85, 0, size * 0.95, -0.85, 0.85)
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(size * 0.72, -r * 0.35, size * 0.38, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#14121d'
    ctx.beginPath()
    ctx.arc(size * 0.68, -r * 0.35, size * 0.21, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(size * 0.6, -r * 0.35 - size * 0.09, size * 0.07, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(20,10,30,.85)'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.ellipse(0, 0, size * 0.2, r, 0, 0, TAU)
    ctx.fill()
    ctx.stroke()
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

  // scrolling blows up a wind
  useEffect(() => {
    if (!enabled) return
    let last = window.scrollY
    const scroll = () => {
      s.wind = min(2, s.wind + abs(window.scrollY - last) * 0.004)
      last = window.scrollY
      s.awake = 9
      wake()
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
