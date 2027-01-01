import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface BanderitasRepinBuntingProps extends AnticProps {
  /** Whatever the bunting is pinned to. */
  children?: ReactNode
  /** Flag colours, in order. */
  colors?: string[]
  /** Colour of the pin heads. Default `"#ffffff"`. */
  pinColor?: string
  /** How many pins hold it up, 2 to 5. Default 3. */
  pins?: number
  /** Flags between two pins. Default 8. */
  flags?: number
  /** Height of a flag in px. Default 34. */
  flagSize?: number
  /** How far it sags, 0 tight to 1 loose. Default 0.4. */
  slack?: number
  className?: string
  style?: CSSProperties
}

const TOP = 34
const SIDE = 34
const BELOW = 90
const MAX = 65 // nodes
const { sin, cos, abs, min, max, hypot, ceil, atan2 } = Math

/**
 * Fiesta bunting pinned along your card. Pull a pin out and push it in somewhere else, tap
 * a flag to change its colour, or yank until every pin pops and the whole string comes down.
 */
export function BanderitasRepinBunting({
  children,
  colors = ['#ff3d68', '#ffc928', '#27c46b', '#2aa7ff', '#ff7a1f', '#b05cff'],
  pinColor = '#ffffff',
  pins = 3,
  flags = 8,
  flagSize = 34,
  slack = 0.4,
  className,
  style,
  ...schedule
}: BanderitasRepinBuntingProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    x: new Float64Array(MAX), y: new Float64Array(MAX),
    px: new Float64Array(MAX), py: new Float64Array(MAX),
    a: new Float64Array(MAX), va: new Float64Array(MAX), // flags swinging
    shade: new Uint8Array(MAX), flip: new Float64Array(MAX),
    pin: [] as (null | [number, number])[], // where each pin is stuck, null when it is out
    n: 0, seg: 20,
    node: -1, held: false,
    sx: 0, sy: 0, moved: false,
    down: 0, // seconds with every pin out
    back: 0, // hanging itself up again
    gust: 0,
    key: '',
    bits: [] as { x: number; y: number; vx: number; vy: number; a: number; life: number; c: string }[],
  }).current
  const per = clamp(Math.round(flags), 3, 14)
  const P = clamp(Math.round(pins), 2, 5)
  const color = (i: number) => colors[(i + s.shade[i]) % max(1, colors.length)] ?? '#ff3d68'

  const near = (x: number, y: number) => {
    let best = -1
    let d = 20
    for (let i = 0; i < s.n; i++) {
      // pins are easier to catch than string
      const e = hypot(x - s.x[i], y - s.y[i]) - (i % per ? 0 : 7)
      if (e < d) [d, best] = [e, i]
    }
    return best
  }
  /** The flag under a point, or -1. */
  const flag = (x: number, y: number) => {
    for (let i = 0; i < s.n - 1; i++) {
      const dx = x - (s.x[i] + s.x[i + 1]) / 2
      const dy = y - (s.y[i] + s.y[i + 1]) / 2
      const down = dy * cos(s.a[i]) + dx * sin(s.a[i])
      if (down > 0 && down < flagSize && abs(dx * cos(s.a[i]) - dy * sin(s.a[i])) < s.seg * 0.5 * (1.15 - down / flagSize)) return i
    }
    return -1
  }
  const hit = (x: number, y: number) => near(x, y) >= 0 || flag(x, y) >= 0
  const grab = (x: number, y: number) => {
    const f = flag(x, y)
    const i = near(x, y)
    if (i < 0 && f < 0) return false
    s.held = true
    s.moved = false
    s.sx = x
    s.sy = y
    s.node = i >= 0 && (i % per === 0 || f < 0) ? i : f
    s.back = s.down = 0
    return true
  }
  const paper = (x: number, y: number, n: number) => {
    for (let i = 0; i < n && s.bits.length < 80; i++) {
      const a = rand(0, TAU)
      const v = rand(40, 230)
      s.bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 70, a: rand(0, 6), life: rand(0.6, 1.3), c: colors[i % max(1, colors.length)] ?? pinColor })
    }
  }
  const pop = (k: number) => {
    s.pin[k] = null
    paper(s.x[k * per], s.y[k * per], 7)
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const wide = w - SIDE * 2
    const spot = (k: number): [number, number] => [SIDE + 8 + ((wide - 16) * k) / (P - 1), TOP + 8]
    const n = per * (P - 1) + 1
    const span = (wide - 16) / (P - 1)
    const key = `${w} ${P} ${per} ${slack}`
    if (s.key !== key) {
      s.key = key
      s.n = n
      s.seg = (span * (1.03 + clamp(slack, 0, 1) * 0.3)) / per
      s.pin = Array.from({ length: P }, (_, k) => spot(k))
      for (let i = 0; i < n; i++) {
        const u = (i % per) / per
        s.x[i] = s.px[i] = SIDE + 8 + ((wide - 16) * i) / (n - 1)
        s.y[i] = s.py[i] = TOP + 8 + sin(u * Math.PI) * span * (0.12 + slack * 0.28)
      }
    }
    const { x, y, px, py } = s
    if (s.held && hypot(pointer.x - s.sx, pointer.y - s.sy) > 6) s.moved = true
    const hx = clamp(pointer.x, 8, w - 8)
    const hy = clamp(pointer.y, 8, h - 12)
    if (s.held && !pointer.down) {
      s.held = false
      const k = s.node / per
      if (!s.moved) {
        const f = flag(s.sx, s.sy)
        if (f >= 0) {
          s.shade[f] = (s.shade[f] + 1) % 200
          s.flip[f] = 1
          s.va[f] += 9
        }
      } else if (Number.isInteger(k)) {
        // push the pin in: onto the nearest edge if one is close, otherwise right here
        const c = canvas.getBoundingClientRect()
        let best: [number, number] | null = hx > SIDE && hx < w - SIDE && hy > TOP && hy < h - BELOW ? [hx, hy] : null
        let d = 24
        for (const el of [...(host.current?.querySelectorAll('*') ?? [])].slice(0, 80)) {
          const r = el.getBoundingClientRect()
          if (el === canvas || r.width < 40 || r.height < 18) continue
          const l = r.left - c.left
          const u = r.top - c.top
          const qx = clamp(hx, l, l + r.width)
          for (const qy of [u, u + r.height]) {
            const e = hypot(hx - qx, hy - qy)
            if (e < d) [d, best] = [e, [qx, qy]]
          }
        }
        s.pin[k] = best
        if (best) paper(best[0], best[1], 10)
      }
      s.node = -1
    }

    // ---- string
    let move = 0
    if (!reduced || s.held) {
      const steps = reduced ? 3 : max(1, ceil(dt / 0.009))
      const q = reduced ? 0.01 : dt / steps
      for (let j = 0; j < steps && q; j++) {
        const drag = Math.exp(-q * 2.6)
        for (let i = 0; i < n; i++) {
          const vx = clamp((x[i] - px[i]) * drag, -14, 14)
          const vy = clamp((y[i] - py[i]) * drag, -14, 14)
          px[i] = x[i]
          py[i] = y[i]
          x[i] += vx + s.gust * sin(i * 0.7 + t * 9) * 420 * q * q
          y[i] += vy + 1100 * q * q
        }
        for (let it = 0; it < 24; it++) {
          if (s.held && s.moved) [x[s.node], y[s.node]] = [hx, hy]
          for (let k = 0; k < P; k++) {
            const p = s.pin[k]
            if (p && !(s.held && s.node === k * per)) [x[k * per], y[k * per]] = p
          }
          for (let i = 0; i < n - 1; i++) {
            const dx = x[i + 1] - x[i]
            const dy = y[i + 1] - y[i]
            const d = hypot(dx, dy) || 1
            if (d <= s.seg) continue
            const m = ((d - s.seg) / d) * 0.5
            x[i] += dx * m
            y[i] += dy * m
            x[i + 1] -= dx * m
            y[i + 1] -= dy * m
          }
        }
        // pulled too tight: the pin at the far end pops out
        if (s.held && s.moved) {
          for (let k = 0; k < P; k++) {
            const i = k * per
            if (i === s.node || !s.pin[k]) continue
            const pull = max(i ? hypot(x[i] - x[i - 1], y[i] - y[i - 1]) : 0, i < n - 1 ? hypot(x[i] - x[i + 1], y[i] - y[i + 1]) : 0)
            if (pull > s.seg * 1.32) pop(k)
          }
        }
      }
      if (s.held && s.moved && s.node % per === 0) s.pin[s.node / per] = null
      for (let i = 0; i < n; i++) move = max(move, abs(x[i] - px[i]) + abs(y[i] - py[i]))
    }
    // all down: it lies about for a moment, then goes back up
    const lost = !s.held && s.pin.every((p) => !p)
    if (lost) {
      s.down += reduced ? 9 : dt
      if (s.down > 1.5) {
        s.down = 0
        if (reduced) s.key = ''
        else {
          s.back = 0.001
          s.pin = Array.from({ length: P }, (_, k) => [x[k * per], min(y[k * per], h + 10)])
        }
      }
    }
    if (s.back) {
      s.back = min(1, s.back + dt * 1.3)
      const e = s.back * s.back * (3 - 2 * s.back)
      s.pin.forEach((p, k) => {
        if (!p) return
        const [gx, gy] = spot(k)
        p[0] += (gx - p[0]) * e * 0.35
        p[1] += (gy - p[1]) * e * 0.35
      })
      if (s.back === 1) {
        s.back = 0
        s.pin.forEach((p, k) => p && ([p[0], p[1]] = spot(k)))
      }
    }
    s.gust = max(0, s.gust - dt * 0.9)

    // ---- flags
    let sway = 0
    for (let i = 0; i < n - 1; i++) {
      const fx = (x[i] + x[i + 1]) / 2
      const fy = (y[i] + y[i + 1]) / 2 + flagSize * 0.5
      if (!reduced) {
        const v = (x[i] - px[i]) * 9
        const brush = pointer.inside && !s.held && hypot(pointer.x - fx, pointer.y - fy) < 26 ? clamp(pointer.vx, -900, 900) * 0.09 : 0
        s.va[i] += (-sin(s.a[i]) * 90 - s.va[i] * 3.6 - clamp(v, -30, 30) * 2 + brush + s.gust * sin(t * 13 + i * 1.7) * 60) * dt
        s.a[i] = clamp(s.a[i] + s.va[i] * dt, -1.5, 1.5)
        if (s.flip[i]) s.flip[i] = max(0, s.flip[i] - dt * 3)
        sway = max(sway, abs(s.a[i]) + abs(s.va[i]) * 0.2)
      } else s.a[i] = s.flip[i] = 0
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    for (let i = 0; i < n - 1; i++) {
      const dx = x[i + 1] - x[i]
      const dy = y[i + 1] - y[i]
      const W = min(hypot(dx, dy), s.seg) * 0.46
      ctx.save()
      ctx.globalAlpha = clamp((h - y[i]) / 30, 0, 1)
      ctx.translate((x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2)
      ctx.rotate(clamp(atan2(dy, dx), -0.7, 0.7) * 0.6 - s.a[i])
      ctx.scale(cos(s.flip[i] * TAU) || 0.01, 1)
      // cloth: a curl at the tip and a fold down one side
      const curl = clamp(s.va[i] * 1.2, -7, 7)
      ctx.beginPath()
      ctx.moveTo(-W, -1)
      ctx.lineTo(W, -1)
      ctx.quadraticCurveTo(W * 0.5, flagSize * 0.55, curl, flagSize)
      ctx.quadraticCurveTo(-W * 0.5, flagSize * 0.55, -W, -1)
      ctx.fillStyle = color(i)
      ctx.fill()
      const g = ctx.createLinearGradient(-W, 0, W, flagSize * 0.3)
      g.addColorStop(0, 'rgba(255,255,255,.32)')
      g.addColorStop(0.48, 'rgba(255,255,255,0)')
      g.addColorStop(0.52, 'rgba(0,0,30,.2)')
      g.addColorStop(1, 'rgba(0,0,30,.06)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.5)'
      ctx.fillRect(-W, -1, W * 2, 3)
      ctx.restore()
    }
    ctx.strokeStyle = '#f2e6cf'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    for (let i = 0; i < n; i++) ctx.lineTo(x[i], y[i])
    ctx.stroke()
    for (let k = 0; k < P; k++) {
      const i = k * per
      const out = !s.pin[k]
      const X = x[i]
      const Y = y[i]
      ctx.strokeStyle = '#aab3c4'
      ctx.lineWidth = 1.8
      if (out) {
        ctx.beginPath()
        ctx.moveTo(X, Y)
        ctx.lineTo(X + 3, Y + 13)
        ctx.stroke()
      } else {
        ctx.fillStyle = 'rgba(0,0,0,.35)'
        ctx.beginPath()
        ctx.ellipse(X + 3, Y + 4, 7, 5, 0.4, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = pinColor
      ctx.beginPath()
      ctx.arc(X, Y, 7, 0, TAU)
      ctx.fill()
      const g = ctx.createRadialGradient(X - 2.5, Y - 3, 0, X, Y, 7.5)
      g.addColorStop(0, 'rgba(255,255,255,.95)')
      g.addColorStop(0.4, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(20,10,50,.5)')
      ctx.fillStyle = g
      ctx.fill()
    }
    for (const b of s.bits) {
      b.life -= dt
      b.vx *= 1 - 2 * dt
      b.vy = min(b.vy + 480 * dt, 120)
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.save()
      ctx.globalAlpha = clamp(b.life * 3, 0, 1)
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a + t * 6)
      ctx.fillStyle = b.c
      ctx.fillRect(-3, -2, 6, 4)
      ctx.restore()
    }
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return !reduced && (s.held || lost || !!s.back || s.gust > 0 || !!s.bits.length || move > 0.12 || sway > 0.03 || (hot && abs(pointer.vx) > 5))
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

  // scrolling makes a breeze
  useEffect(() => {
    if (!enabled) return
    const scroll = () => {
      s.gust = min(1, s.gust + 0.12)
      wake()
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
