import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface RabbitLanternPullProps extends AnticProps {
  /** The bar or card the lantern rolls along. */
  children?: ReactNode
  /** Paper colour. Default `"#fff4ea"`. */
  color?: string
  /** Colour of the ears, frame, wheels and tassel. Default `"#ff5d73"`. */
  trim?: string
  /** Colour of the light inside. Default `"#ffc25a"`. */
  glow?: string
  /** Size, 1 is about 90 px long. Default 1. */
  scale?: number
  /** Length of the string in px. Default 96. */
  string?: number
  /** How much scrolling the page tugs it along, 0 to 3. Default 1. */
  scrollPull?: number
  className?: string
  style?: CSSProperties
}

const TOP = 168
const SIDE = 72
const BELOW = 110
// a rigid frame of three points: rear wheel, front wheel, body
const A = 0
const F = 1
const C = 2
const { sin, cos, abs, min, max, hypot, atan2, sign, ceil } = Math

/**
 * A paper rabbit lantern on wheels. Take the stick and pull: it trundles after you,
 * hops when you jerk the string, dangles off the end of the card and climbs back.
 */
export function RabbitLanternPull({
  children,
  color = '#fff4ea',
  trim = '#ff5d73',
  glow = '#ffc25a',
  scale = 1,
  string = 96,
  scrollPull = 1,
  className,
  style,
  ...schedule
}: RabbitLanternPullProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: [0, 0, 0],
    y: [0, 0, 0],
    px: [0, 0, 0],
    py: [0, 0, 0],
    hx: 0, hy: 0, hpx: 0, hpy: 0, // the stick at the end of the string
    held: false,
    body: false, // holding the rabbit itself, not the stick
    face: 1, look: 1, // which way it faces, and the turn in progress
    roll: 0,
    flare: 0,
    ear: 0, ev: 0,
    lit: 0,
    tug: 0,
    key: '',
    dust: [] as { x: number; y: number; vx: number; vy: number; life: number; r: number }[],
  }).current
  const L = 50 * scale // between the wheels
  const D = 47 * scale // wheel to body
  const W = 10 * scale // wheel radius
  const mid = () => [(s.x[A] + s.x[F]) / 2, (s.y[A] + s.y[F]) / 2]

  const onBody = (x: number, y: number) => hypot(x - s.x[C], y - s.y[C]) < 36 * scale
  const hit = (x: number, y: number) => hypot(x - s.hx, y - s.hy) < 24 || onBody(x, y)
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    s.body = hypot(x - s.hx, y - s.hy) >= 24
    s.flare = 1
    s.ev -= 6
    return true
  }
  const place = (x: number, y: number) => {
    const up = Math.sqrt(D * D - (L * L) / 4)
    for (let i = 0; i < 3; i++) {
      s.x[i] = s.px[i] = x + [-L / 2, L / 2, 0][i]
      s.y[i] = s.py[i] = i === C ? y - up : y
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const key = `${w} ${scale} ${string}`
    const floor = TOP - W
    if (s.key !== key) {
      s.key = key
      place(SIDE + (w - SIDE * 2) * 0.3, floor)
      s.hx = s.hpx = s.x[F] + string * 0.86
      s.hy = s.hpy = TOP - 5
    }
    if (!pointer.down) s.held = false
    const tx = clamp(pointer.x, 30, w - 30)
    const ty = clamp(pointer.y, 8, h - 12)
    const { x, y, px, py } = s
    let moving = 0
    const [mx0, my0] = mid()
    const cx0 = x[C]
    const sx0 = s.hx

    if (reduced) {
      if (s.held) {
        place(clamp(s.body ? tx : tx - sign(tx - x[C]) * string, SIDE + L, w - SIDE - L), floor)
        s.hx = s.body ? clamp(x[F] + string * 0.8, 8, w - 8) : tx
        s.hy = s.body ? TOP - 5 : ty
        s.face = s.look = s.hx < x[C] ? -1 : 1
      }
    } else {
      const n = max(1, ceil(dt / 0.006))
      const q = dt / n
      // scrolling pulls it, but never off the end
      const tug = clamp(s.tug, -80, 80) * scrollPull * (s.tug > 0 ? clamp((w - SIDE - L - x[C]) / 60, 0, 1) : clamp((x[C] - SIDE - L) / 60, 0, 1))
      s.tug = 0
      for (let k = 0; k < n && q; k++) {
        const cap = 1500 * q
        for (let i = 0; i < 3; i++) {
          const grounded = i < 2 && y[i] >= floor - 0.6 && x[i] > SIDE - 4 && x[i] < w - SIDE + 4
          const drag = Math.exp(-q * (grounded ? 1.7 : 0.7))
          const vx = clamp((x[i] - px[i]) * drag, -cap, cap) + (k ? 0 : tug * 0.008)
          const vy = clamp((y[i] - py[i]) * Math.exp(-q * 0.6), -cap, cap)
          px[i] = x[i]
          py[i] = y[i]
          x[i] += vx
          y[i] += vy + 1700 * q * q
        }
        if (s.held && !s.body) {
          s.hpx = s.hx
          s.hpy = s.hy
          s.hx += (tx - s.hx) * min(1, q * 34)
          s.hy += (ty - s.hy) * min(1, q * 34)
        } else {
          const vx = clamp((s.hx - s.hpx) * Math.exp(-q * 2.4), -cap, cap)
          const vy = clamp((s.hy - s.hpy) * Math.exp(-q * 1), -cap, cap)
          s.hpx = s.hx
          s.hpy = s.hy
          s.hx += vx
          s.hy += vy + 1700 * q * q
          if (s.hy > TOP - 4 && s.hy < h - BELOW + 6 && s.hx > SIDE && s.hx < w - SIDE) {
            // it lies on top; dragged in from the side, it climbs up there
            s.hy = s.hpy = max(TOP - 4, s.hy - 2.5)
            s.hpx = s.hx - (s.hx - s.hpx) * Math.exp(-q * 12)
          }
        }
        for (let it = 0; it < 10; it++) {
          if (s.held && s.body) {
            const ex = (tx - x[C]) * 0.3
            const ey = (ty - y[C]) * 0.3
            for (let i = 0; i < 3; i++) [x[i], y[i]] = [x[i] + ex * (i === C ? 1 : 0.6), y[i] + ey * (i === C ? 1 : 0.6)]
          }
          // the string only pulls when it is taut, at the leading wheel
          const e = s.face > 0 ? F : A
          const dx = s.hx - x[e]
          const dy = s.hy - y[e]
          const d = hypot(dx, dy) || 1
          if (d > string) {
            const m = (d - string) / d
            const give = s.held && !s.body ? 0 : 0.85
            s.hx -= dx * m * give
            s.hy -= dy * m * give
            x[e] += dx * m * (1 - give) * 0.7
            y[e] += dy * m * (1 - give) * 0.7
            x[C] += dx * m * (1 - give) * 0.3
            y[C] += dy * m * (1 - give) * 0.3
          }
          for (const [i, j, len] of [[A, F, L], [A, C, D], [F, C, D]] as const) {
            const ux = x[j] - x[i]
            const uy = y[j] - y[i]
            const u = hypot(ux, uy) || 1
            const m = ((u - len) / u) * 0.5
            x[i] += ux * m
            y[i] += uy * m
            x[j] -= ux * m
            y[j] -= uy * m
          }
          // let go, it stops at the ends of the bar; pulled, it goes over
          if (!s.held && max(y[A], y[F]) > floor - 3 && max(y[A], y[F]) < floor + 3) {
            const lack = max(0, SIDE + 6 - x[A]) - max(0, x[F] - w + SIDE + 6)
            for (let i = 0; i < 3 && abs(lack) < L; i++) {
              // moved, not pushed: it must not pick up speed from this
              x[i] += lack * 0.2
              px[i] += lack * 0.2
            }
          }
          for (let i = 0; i < 3; i++) {
            const r = i === C ? 20 * scale : W
            // stay in the picture: ears at the top, and room to dangle beside the bar
            y[i] = max(y[i], (i === C ? 66 : 106) * scale)
            x[i] = clamp(x[i], (i === C ? 46 : 26) * scale, w - (i === C ? 46 : 26) * scale)
            // against the box of the card
            const nx = clamp(x[i], SIDE, w - SIDE)
            const ny = clamp(y[i], TOP, h - BELOW)
            const ex = x[i] - nx
            const ey = y[i] - ny
            const dd = hypot(ex, ey)
            if (dd >= r) continue
            if (dd) {
              x[i] = nx + (ex / dd) * r
              y[i] = ny + (ey / dd) * r
            } else y[i] = TOP - r
          }
        }
      }
      const [m1, m2] = mid()
      moving = dt ? abs(m1 - mx0) + abs(m2 - my0) + abs(x[C] - cx0) + abs(s.hx - sx0) * 0.5 : 1
      // landing after a hop kicks up dust
      const vy = q ? (y[C] - py[C]) / q : 0
      if (s.lit < -260 || (s.lit > 260 && abs(vy) < 60)) {
        if (abs(vy) < 60 && y[A] > floor - 3) {
          for (let i = 0; i < 9; i++) s.dust.push({ x: x[C] + rand(-L, L) * 0.6, y: TOP - 2, vx: rand(-60, 60), vy: rand(-50, -10), life: rand(0.4, 0.8), r: rand(2, 5) })
          s.ev += 9
          s.flare = 1
        }
      }
      s.lit = vy
      // tipped over: shake itself back onto its wheels
      if (!s.held && y[C] > min(y[A], y[F]) - 10 * scale && moving < 0.5 && y[C] < TOP + 4) {
        x[C] += (mid()[0] - x[C]) * 0.4
        y[C] -= 9 * scale
      }
      // gone over the edge for good: a new start from above
      if (min(y[A], y[F], y[C]) > h + 30 || (!s.held && y[C] > TOP + 20 && moving < 0.12)) {
        place(clamp(x[C], SIDE + L, w - SIDE - L), 70 * scale)
        s.hx = s.hpx = x[C] + s.face * string * 0.7
        s.hy = s.hpy = 70
      }
    }
    const [mx, my] = mid()
    s.roll += (mx - mx0) / W
    if (abs(s.hx - mx) > L * 1.15) s.face = sign(s.hx - mx)
    s.look += (s.face - s.look) * (reduced ? 1 : min(1, dt * 12))
    s.flare = max(0, s.flare - dt * 1.3)
    s.ev += (-s.ear * 260 - s.ev * 7 + clamp((s.px[C] - s.x[C]) * 60 * s.face, -160, 160)) * dt
    s.ear = reduced ? 0 : clamp(s.ear + s.ev * dt, -0.9, 0.9)

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const fade = clamp((h - y[C]) / 40, 0, 1)
    ctx.globalAlpha = fade
    const e = s.face > 0 ? F : A
    // light on the card and in the air
    const r = max(30, min((74 + s.flare * 30 + (reduced ? 0 : sin(t * 13) * 1.5)) * scale, y[C], x[C], w - x[C]))
    const g = ctx.createRadialGradient(x[C], y[C], 0, x[C], y[C], r)
    g.addColorStop(0, glow)
    g.addColorStop(1, 'rgba(255,160,60,0)')
    ctx.globalAlpha = fade * (0.42 + s.flare * 0.25)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x[C], y[C], r, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = fade

    const a = atan2(y[F] - y[A], x[F] - x[A])
    for (let i = 0; i < 2; i++) wheel(ctx, x[i], y[i], -0.16)
    ctx.save()
    ctx.translate(mx, my)
    ctx.rotate(a)
    ctx.scale(scale * (abs(s.look) < 0.12 ? 0.12 : s.look), scale)
    rabbit(ctx, t, reduced)
    ctx.restore()
    for (let i = 0; i < 2; i++) wheel(ctx, x[i], y[i], 0)
    // string and stick
    const slack = max(0, string - hypot(s.hx - x[e], s.hy - y[e]))
    ctx.strokeStyle = '#f0dcb8'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(x[e] + s.face * 8 * scale, y[e] - 5 * scale)
    ctx.quadraticCurveTo((x[e] + s.hx) / 2, min(max(s.hy, y[e]) + slack * 0.6, s.held ? 1e4 : TOP - 1), s.hx, s.hy)
    ctx.stroke()
    ctx.save()
    ctx.translate(s.hx, s.hy)
    ctx.rotate(s.held && !s.body ? 0.5 * s.face : 0.06)
    for (const [lw, c] of [[7, '#7a5422'], [3, '#d8ab5e']] as const) {
      ctx.lineWidth = lw
      ctx.strokeStyle = c
      ctx.beginPath()
      ctx.moveTo(-3 * s.face, 0)
      ctx.lineTo(24 * s.face, s.held && !s.body ? -6 : 0)
      ctx.stroke()
    }
    ctx.restore()
    for (const p of s.dust) {
      p.life -= dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = clamp(p.life, 0, 0.5)
      ctx.fillStyle = '#cfc6bb'
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * (1.6 - p.life), 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.dust = reduced ? [] : s.dust.filter((p) => p.life > 0)
    return !reduced && (s.held || moving > 0.12 || s.flare > 0 || !!s.dust.length || abs(s.ev) + abs(s.ear) > 0.03 || abs(s.face - s.look) > 0.01)
  }

  const wheel = (ctx: CanvasRenderingContext2D, x: number, y: number, back: number) => {
    ctx.save()
    ctx.translate(x + back * 30 * scale, y + back * 16 * scale)
    ctx.rotate(s.roll)
    ctx.scale(scale, scale)
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.arc(0, 0, 10, 0, TAU)
    ctx.fill()
    ctx.fillStyle = back ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.18)'
    ctx.fill()
    ctx.fillStyle = '#ffe2a6'
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.ellipse(cos((i * TAU) / 5) * 5.4, sin((i * TAU) / 5) * 5.4, 2.6, 1.6, (i * TAU) / 5, 0, TAU)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(0, 0, 1.8, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  /** Drawn facing right; the origin is midway between the wheels. */
  const rabbit = (ctx: CanvasRenderingContext2D, t: number, reduced: boolean) => {
    const paper = (path: () => void, x: number, y: number, r: number) => {
      ctx.beginPath()
      path()
      ctx.fillStyle = color
      ctx.fill()
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(255,196,84,.95)')
      g.addColorStop(0.55, 'rgba(255,150,60,.35)')
      g.addColorStop(1, 'rgba(150,50,60,.28)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = trim
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
    // axle
    ctx.strokeStyle = '#7a5422'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-28, 0)
    ctx.lineTo(30, 0)
    ctx.moveTo(-14, 0)
    ctx.lineTo(-14, -12)
    ctx.moveTo(14, 0)
    ctx.lineTo(14, -12)
    ctx.stroke()
    // tail, ears behind, body
    paper(() => ctx.arc(-37, -34, 8.5, 0, TAU), -35, -34, 14)
    for (const [k, x] of [[1.25, 21], [1, 27]] as const) {
      ctx.save()
      ctx.translate(x, -61)
      ctx.rotate(-0.42 + s.ear * k)
      paper(() => ctx.ellipse(-2, -19, 7, 22, -0.1, 0, TAU), 0, 4, 40)
      ctx.fillStyle = trim
      ctx.globalAlpha *= 0.55
      ctx.beginPath()
      ctx.ellipse(-2, -18, 3, 15, -0.1, 0, TAU)
      ctx.fill()
      ctx.globalAlpha /= 0.55
      ctx.restore()
    }
    paper(() => ctx.ellipse(-6, -32, 34, 25, -0.08, 0, TAU), -6, -30, 40)
    // bamboo ribs showing through
    ctx.strokeStyle = 'rgba(150,70,40,.4)'
    ctx.lineWidth = 1.2
    for (const k of [0.33, 0.7]) {
      ctx.beginPath()
      ctx.ellipse(-6, -32, 34 * k, 25, -0.08, 0, TAU)
      ctx.stroke()
    }
    ctx.fillStyle = trim
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      ctx.beginPath()
      ctx.arc(-14 + cos(a) * 5.4, -32 + sin(a) * 5.4, 4, 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = '#ffe08a'
    ctx.beginPath()
    ctx.arc(-14, -32, 3.2, 0, TAU)
    ctx.fill()
    // head
    paper(() => ctx.ellipse(27, -47, 19, 17, 0.1, 0, TAU), 25, -45, 25)
    ctx.fillStyle = 'rgba(255,80,110,.5)'
    ctx.beginPath()
    ctx.ellipse(30, -40, 4.6, 3, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#3a1822'
    ctx.beginPath()
    ctx.arc(34, -50, 3.2, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(35, -51.2, 1.1, 0, TAU)
    ctx.fill()
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.arc(45.5, -45, 2.3, 0, TAU)
    ctx.fill()
    // tassel on the chest
    const sway = reduced ? 0 : s.ear * 14 + sin(t * 3) * 0.6
    ctx.strokeStyle = trim
    ctx.lineWidth = 1.6
    for (let i = -2; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(24, -29)
      ctx.quadraticCurveTo(24 + i, -22, 24 + i * 2 + sway, -13)
      ctx.stroke()
    }
    ctx.fillStyle = '#ffd76a'
    ctx.beginPath()
    ctx.arc(24, -29, 3, 0, TAU)
    ctx.fill()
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

  // scrolling the page tugs it along
  useEffect(() => {
    if (!enabled) return
    let last = window.scrollY
    const scroll = () => {
      s.tug += window.scrollY - last
      last = window.scrollY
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
