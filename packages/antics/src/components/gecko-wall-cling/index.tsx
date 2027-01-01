import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface GeckoWallClingProps extends AnticProps {
  /** The card or panel the gecko clings to. */
  children: ReactNode
  /** Length of the gecko, nose to tail, in px. Default 150. */
  size?: number
  /** Skin colour. Default `"#57c98a"`. */
  color?: string
  /** Colour of the spots and toe pads. Default `"#ffb454"`. */
  spotColor?: string
  /** Running speed, 1 is normal. Default 1. */
  speed?: number
  /** Seconds a lost tail takes to grow back. Default 5. */
  regrow?: number
  /** Corner radius of the wrapped element, in px. Default 14. */
  radius?: number
  /** Called when the tail comes off. */
  onTailDrop?: () => void
  className?: string
  style?: CSSProperties
}

interface P { x: number; y: number; ox: number; oy: number }

const { atan2, cos, exp, hypot, max, min, sin, PI } = Math
const AIR = 110 // room round the element
const N = 13 // points along the back: 0 head, 2 shoulders, 6 hips, 7.. tail
const WIDE = [0.05, 0.05, 0.075, 0.085, 0.085, 0.078, 0.062, 0.05, 0.043, 0.035, 0.026, 0.016, 0.004]
const LEGS = [[2, -1], [2, 1], [6, -1], [6, 1]]
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`
const point = (x = 0, y = 0): P => ({ x, y, ox: x, oy: y })

/**
 * A gecko clings to the outside edge of a card and dashes round it. Pull it
 * off, toe by toe, and throw it: it slaps back on wherever it lands. Pull its
 * tail and the tail comes off in your hand, still wriggling, and it runs for
 * it while a new one grows.
 */
export function GeckoWallCling({
  children,
  size = 150,
  color = '#57c98a',
  spotColor = '#ffb454',
  speed = 1,
  regrow = 5,
  radius = 14,
  onTailDrop,
  className,
  style,
  ...schedule
}: GeckoWallClingProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    p: Array.from({ length: N }, () => point()),
    feet: Array.from({ length: 4 }, () => ({ x: 0, y: 0, fx: 0, fy: 0, k: 1 })),
    stump: [] as P[], // the tail that came off
    stumpHeld: false,
    u: 0,
    to: 0,
    wait: 1.4,
    tail: 1,
    mode: 'cling' as 'cling' | 'held' | 'tug' | 'fly',
    loose: false, // all four feet are off the wall
    grab: 0,
    gx: 0,
    gy: 0,
    splat: 0,
    panic: 0,
    was: false,
    set: '',
    quiet: 0,
    cursor: '',
  }).current
  /** Index of the point under the pointer, or -1. */
  const hit = (x: number, y: number) => {
    let best = -1
    let near = size * 0.14
    s.p.forEach((q, i) => {
      if (i > 6 && s.tail < 0.6) return
      const d = hypot(x - q.x, y - q.y)
      if (d < near) {
        near = d
        best = i
      }
    })
    return best
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const W = w - AIR * 2
    const H = h - AIR * 2
    if (W < 40 || H < 20) return
    const p = s.p
    const seg = size / (N - 1)
    const off = size * 0.1 // its middle stays this far outside the edge
    const r = clamp(radius, 0, min(W, H) / 2) + off
    /* the track: the element's outline, pushed out by `off` */
    const L = [W - 2 * r + 2 * off, H - 2 * r + 2 * off]
    const arc = (r * PI) / 2
    const round = 2 * (L[0] + L[1]) + 4 * arc
    const edge = (u: number): [number, number] => {
      u = ((u % round) + round) % round
      let x = AIR - off + r
      let y = AIR - off
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2
        const l = L[i % 2]
        if (u <= l) return [x + cos(a) * u, y + sin(a) * u]
        u -= l
        const cx = x + cos(a) * l - sin(a) * r
        const cy = y + sin(a) * l + cos(a) * r
        if (u <= arc) return [cx + sin(a + u / r) * r, cy - cos(a + u / r) * r]
        u -= arc
        x = cx + cos(a) * r
        y = cy + sin(a) * r
      }
      return [x, y]
    }
    const nearest = (x: number, y: number) => {
      let best = 0
      let far = 1e9
      for (let i = 0; i < 120; i++) {
        const u = (i / 120) * round
        const [ex, ey] = edge(u)
        const d = hypot(ex - x, ey - y)
        if (d < far) {
          far = d
          best = u
        }
      }
      return best
    }
    const lay = () => {
      p.forEach((q, i) => {
        ;[q.x, q.y] = edge(s.u - i * seg)
        q.ox = q.x
        q.oy = q.y
      })
      s.mode = 'cling'
      s.loose = false
      s.feet.forEach((f) => (f.k = -1))
    }
    const key = `${w} ${h} ${size}`
    if (s.set !== key) {
      if (!s.set) s.u = L[0] + arc + L[1] * 0.35 + size * 0.45
      s.set = key
      s.to = s.u
      lay()
    }

    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = s.mode === 'cling' ? hit(px, py) : -1
    s.quiet = pointer.inside && hypot(pointer.vx, pointer.vy) > 5 ? 0 : s.quiet + dt
    s.panic = max(0, s.panic - dt)
    s.splat = max(0, s.splat - dt * 1.6)
    if (s.mode !== 'tug') s.tail = min(1, s.tail + dt / max(0.1, regrow))

    if (pressed && over >= 0) {
      s.mode = over > 7 ? 'tug' : 'held'
      s.grab = min(over, 5)
      s.gx = px
      s.gy = py
      s.loose = false
    }

    /** Move two points `rest` apart; `f` is the share the first one gives. */
    const tie = (a: P, b: P, rest: number, f: number, only = 1e9) => {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = hypot(dx, dy) || 1
      if (d > only) return
      const e = 1 - rest / d
      a.x += dx * e * f
      a.y += dy * e * f
      b.x -= dx * e * (1 - f)
      b.y -= dy * e * (1 - f)
    }
    /** Hold a back together; point `pin` does not give way. */
    const chain = (list: P[], pin: number, tail: number) => {
      for (let it = 0; it < 6; it++) {
        for (let i = 1; i < list.length; i++) {
          const l = seg * (i > 6 ? tail : 1)
          const give = (j: number) => (j === pin ? 0 : i === pin ? 1 : 0.5)
          tie(list[i - 1], list[i], l, give(i - 1))
          // it bends, but it does not fold
          if (i > 1) tie(list[i - 2], list[i], l * 1.85, give(i - 2), l * 1.85)
        }
      }
    }
    const inside = (q: P) => {
      q.x = clamp(q.x, off * 2.3, w - off * 2.3)
      q.y = clamp(q.y, off * 2.3, h - off * 2.3)
    }
    const swing = (list: P[], g: number, ax = 0) => {
      const k = exp(-1.6 * dt)
      for (const q of list) {
        const vx = clamp((q.x - q.ox) * k, -24, 24)
        const vy = clamp((q.y - q.oy) * k, -24, 24)
        q.ox = q.x
        q.oy = q.y
        q.x += vx + ax * dt * dt
        q.y += vy + g * dt * dt
      }
    }

    let run = 0
    if (s.mode === 'cling') {
      /* it dashes, stops, and dashes again */
      s.wait -= dt
      if (s.wait <= 0 && s.quiet < 20 && !reduced) {
        s.wait = rand(1.2, 3.6)
        s.to = s.u + rand(0.1, 0.36) * round // always head first
      }
      const gap = s.to - s.u
      if (gap > 1 && !reduced) {
        run = min(gap * 8, (s.panic > 0 ? 620 : 230) * speed)
        s.u += min(gap, run * dt)
        s.wait = max(s.wait, 0.8)
      }
      const [x, y] = edge(s.u)
      const k = min(1, dt * 26)
      if (hypot(x - p[0].x, y - p[0].y) < 3) [p[0].x, p[0].y] = [x, y]
      else {
        p[0].x += (x - p[0].x) * k
        p[0].y += (y - p[0].y) * k
      }
      chain(p, 0, s.tail)
      if (reduced) lay()
      // keep its belly off the card
      for (const q of p) {
        const ix = min(q.x - AIR + off, w - AIR + off - q.x)
        const iy = min(q.y - AIR + off, h - AIR + off - q.y)
        if (ix > 0 && iy > 0) {
          if (ix < iy) q.x += (q.x < w / 2 ? -ix : ix) * 0.5
          else q.y += (q.y < h / 2 ? -iy : iy) * 0.5
        }
        q.ox = q.x
        q.oy = q.y
      }
    } else if (s.mode === 'tug') {
      /* the tail stretches, and stretches, and then comes off */
      const root = p[7]
      const d = hypot(px - root.x, py - root.y)
      const full = seg * (N - 8)
      for (let i = 8; i < N; i++) {
        const f = (i - 7) / (N - 8)
        p[i].x = lerp(root.x, px, f)
        p[i].y = lerp(root.y, py, f)
      }
      if (!pointer.down) s.mode = 'cling'
      else if (d > full * 1.45) {
        s.stump = p.slice(7).map((q) => point(q.x, q.y)).reverse()
        s.stumpHeld = true
        s.tail = 0
        s.panic = 2
        s.mode = 'cling'
        s.to = s.u + round * 0.42
        s.wait = 3
        onTailDrop?.()
      }
    } else if (s.mode === 'held') {
      const d = hypot(px - s.gx, py - s.gy)
      const g = p[s.grab]
      if (!s.loose && d > size * 0.42) s.loose = true
      if (!s.loose) {
        // toes still stuck: only the back comes with you
        const [x, y] = [px - s.gx, py - s.gy]
        p.forEach((q, i) => {
          const [ex, ey] = edge(s.u - i * seg)
          const k = exp(-((i - s.grab) ** 2) / 9)
          q.x = q.ox = lerp(q.x, ex + x * k, 0.5)
          q.y = q.oy = lerp(q.y, ey + y * k, 0.5)
        })
      } else {
        swing(p, 1500)
        g.x = px
        g.y = py
        inside(g)
        chain(p, s.grab, s.tail)
        p.forEach(inside)
      }
      if (!pointer.down) {
        if (s.loose) {
          s.mode = 'fly'
          for (const q of p) {
            q.ox = q.x - clamp(pointer.vx, -1100, 1100) * dt
            q.oy = q.y - clamp(pointer.vy, -1100, 1100) * dt
          }
        } else s.mode = 'cling'
        s.to = s.u
      }
    } else {
      /* in the air: the card pulls it in like a magnet, so it always lands */
      const m = p[3]
      const cx = clamp(m.x, AIR, w - AIR)
      const cy = clamp(m.y, AIR, h - AIR)
      const d = hypot(cx - m.x, cy - m.y) || 1
      swing(p, 300 + ((cy - m.y) / d) * 2100, ((cx - m.x) / d) * 2100)
      chain(p, -1, s.tail)
      p.forEach(inside)
      if (d < off * 1.3 || reduced) {
        s.u = s.to = nearest(p[0].x, p[0].y)
        s.mode = 'cling'
        s.splat = 1
        s.wait = 1.3
        s.feet.forEach((f) => (f.k = -1))
        if (reduced) lay()
      }
    }

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const dark = mix(color, '#07331f', 38)
    const S = size
    /* legs: each foot stays where it was put until the body has moved on */
    LEGS.forEach(([i, k], n) => {
      const a = p[i - 1]
      const b = p[i + 1]
      const q = p[i]
      const th = atan2(a.y - b.y, a.x - b.x)
      const front = (i === 2 ? 0.055 : -0.05) + (run ? 0.045 : 0)
      const air = s.mode === 'fly' || (s.mode === 'held' && s.loose)
      const spread = 1 + s.splat * 0.35
      const kick = air ? sin(t * 21 + n * 1.9) * 0.05 : 0
      const fx = q.x + (cos(th) * (front + kick) - sin(th) * k * 0.155 * spread) * S
      const fy = q.y + (sin(th) * (front + kick) + cos(th) * k * 0.155 * spread) * S
      const f = s.feet[n]
      const lag = hypot(fx - f.x, fy - f.y)
      if (air || f.k < 0) {
        f.x = f.fx = fx
        f.y = f.fy = fy
        f.k = 1
      } else if (s.mode === 'cling') {
        if (f.k >= 1 && lag > S * 0.085) {
          f.k = 0
          f.fx = f.x
          f.fy = f.y
        }
        if (f.k < 1) {
          f.k = min(1, f.k + dt * (run > 300 ? 22 : 12))
          f.x = lerp(f.fx, fx, f.k)
          f.y = lerp(f.fy, fy, f.k)
        }
      }
      ctx.strokeStyle = dark
      ctx.lineWidth = S * 0.042
      ctx.beginPath()
      ctx.moveTo(q.x, q.y)
      ctx.lineTo(f.x, f.y)
      ctx.stroke()
      // round toe pads
      const out = atan2(f.y - q.y, f.x - q.x)
      ctx.lineWidth = S * 0.014
      for (let j = -2; j <= 2; j++) {
        const g = out + j * (0.42 + s.splat * 0.12)
        const tx = f.x + cos(g) * S * 0.046
        const ty = f.y + sin(g) * S * 0.046
        ctx.beginPath()
        ctx.moveTo(f.x, f.y)
        ctx.lineTo(tx, ty)
        ctx.stroke()
        ctx.fillStyle = spotColor
        dot(ctx, tx, ty, S * 0.0145)
      }
    })

    /* the back, from a list of points and widths */
    const skin = (list: P[], width: (i: number) => number, wave: (i: number) => number) => {
      const left: number[][] = []
      const right: number[][] = []
      list.forEach((q, i) => {
        const a = list[max(0, i - 1)]
        const b = list[min(list.length - 1, i + 1)]
        const d = hypot(a.x - b.x, a.y - b.y) || 1
        const nx = -(a.y - b.y) / d
        const ny = (a.x - b.x) / d
        const o = width(i) * S
        const v = wave(i) * S
        left.push([q.x + nx * (v + o), q.y + ny * (v + o)])
        right.unshift([q.x + nx * (v - o), q.y + ny * (v - o)])
      })
      const all = [...left, ...right]
      ctx.beginPath()
      all.forEach(([x, y], i) => {
        const [nx, ny] = all[(i + 1) % all.length]
        if (i) ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
        else ctx.moveTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = dark
      ctx.lineWidth = S * 0.012
      ctx.stroke()
      ctx.fillStyle = spotColor
      list.forEach((q, i) => {
        const o = width(i)
        if (i && o > 0.02) dot(ctx, q.x + sin(i * 2.4) * o * S * 0.45, q.y + cos(i * 2.4) * o * S * 0.45, S * o * 0.3)
      })
    }
    const lazy = s.mode === 'cling' ? 1 : 0
    skin(
      p,
      (i) => WIDE[i] * (i > 6 ? 0.35 + s.tail * 0.65 : 1 + s.splat * 0.25),
      (i) => (i > 7 && !reduced ? sin(t * (over >= 0 ? 9 : 2.4) - i * 0.7) * (i - 7) * 0.009 * lazy * s.tail : i && run ? sin(s.u * 0.09 - i * 0.8) * 0.012 : 0),
    )

    /* head */
    const head = p[0]
    const th = atan2(head.y - p[1].y, head.x - p[1].x)
    ctx.save()
    ctx.translate(head.x, head.y)
    ctx.rotate(th)
    ctx.scale(S, S)
    const lick = (t * 0.17) % 1
    if (lick > 0.95 && s.mode === 'cling') {
      ctx.strokeStyle = '#ff7d94'
      ctx.lineWidth = 0.02
      ctx.beginPath()
      ctx.moveTo(0.08, 0)
      ctx.lineTo(0.08 + sin((lick - 0.95) * 20 * PI) * 0.1, 0.012)
      ctx.stroke()
    }
    ctx.fillStyle = color
    ctx.strokeStyle = dark
    ctx.lineWidth = 0.012
    ctx.beginPath()
    ctx.moveTo(-0.07, 0)
    ctx.bezierCurveTo(-0.06, -0.105, 0.03, -0.1, 0.085, -0.05)
    ctx.quadraticCurveTo(0.125, 0, 0.085, 0.05)
    ctx.bezierCurveTo(0.03, 0.1, -0.06, 0.105, -0.07, 0)
    ctx.fill()
    ctx.stroke()
    // eyes look at the cursor
    const dx = px - head.x
    const dy = py - head.y
    const d = max(40, hypot(dx, dy))
    const lx = ((dx * cos(th) + dy * sin(th)) / d) * 0.012
    const ly = ((dy * cos(th) - dx * sin(th)) / d) * 0.012
    const shut = (t * 0.23) % 1 > 0.965
    const big = s.mode === 'cling' && !s.panic ? 0 : 0.008
    for (const k of [-1, 1]) {
      ctx.fillStyle = dark
      dot(ctx, 0.012, k * 0.064, 0.041 + big)
      ctx.fillStyle = shut ? color : '#fff6d8'
      dot(ctx, 0.012, k * 0.064, 0.033 + big)
      if (shut) continue
      ctx.fillStyle = '#17131c'
      dot(ctx, 0.012 + lx, k * 0.064 + ly, big ? 0.014 : 0.021)
      ctx.fillStyle = '#fff'
      dot(ctx, 0.02 + lx, k * 0.064 + ly - 0.008, 0.007)
    }
    ctx.restore()

    /* the tail that came off wriggles on its own */
    if (s.stump.length) {
      const q = s.stump
      if (!pointer.down) s.stumpHeld = false
      swing(q, 1300)
      if (s.stumpHeld) {
        q[0].x = px
        q[0].y = py
        inside(q[0])
      }
      chain(q, s.stumpHeld ? 0 : -1, 1)
      ctx.globalAlpha = clamp((h - q[0].y) / 40, 0, 1)
      skin(q, (i) => WIDE[N - 1 - i] ?? 0.05, (i) => sin(t * 26 - i * 1.3) * 0.035 * (i ? 1 : 0))
      ctx.globalAlpha = 1
      if (q[0].y > h || reduced) s.stump = []
    }

    const want = s.mode === 'held' || s.mode === 'tug' || s.stumpHeld ? 'grabbing' : over >= 0 ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (s.quiet > 21 && !run && s.mode === 'cling' && !s.stump.length && s.tail === 1)) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top) >= 0 && !isCovered(e, ref.current)) e.preventDefault()
    }
    const events = ['mousedown', 'touchstart'] as const
    for (const type of events) addEventListener(type, guard, { passive: false })
    return () => {
      for (const type of events) removeEventListener(type, guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} bleed={AIR} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
