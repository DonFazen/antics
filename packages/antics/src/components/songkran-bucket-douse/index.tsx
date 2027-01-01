import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SongkranBucketDouseProps extends AnticProps {
  /** The card that gets soaked. */
  children?: ReactNode
  /** Bucket colour. Default `"#ff4f8b"`. */
  bucket?: string
  /** Water colour. Default `"#58c4ff"`. */
  water?: string
  /** Bucket width in px. Default 84. */
  size?: number
  /** How much water it holds, 0.4 to 2. Default 1. */
  amount?: number
  /** Seconds the card takes to dry by itself. Default 9. */
  drying?: number
  /** Called when a throw hits the card. */
  onSplash?: () => void
  className?: string
  style?: CSSProperties
}

const TOP = 178
const SIDE = 26
const BELOW = 46
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math

/**
 * A bucket of water stands on your card. Pick it up, swing it and let go: the water flies out
 * and drenches the card, runs down in rivulets and beads up. Wipe the drops off with the cursor.
 */
export function SongkranBucketDouse({
  children,
  bucket = '#ff4f8b',
  water = '#58c4ff',
  size = 84,
  amount = 1,
  drying = 9,
  onSplash,
  className,
  style,
  ...schedule
}: SongkranBucketDouseProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, // bottom centre of the bucket
    held: false,
    gx: 0, gy: 0,
    full: 1,
    pour: 0, // seconds of pouring left
    aim: 0, dirX: 1,
    slosh: 0, sv: 0,
    sheet: 0, sheetX: 0, // water running down the card, 1 to 0
    knock: 0, kv: 0,
    wx: -1, wy: -1, // where the cursor last wiped
    w: 0,
    told: 0,
    air: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number }[],
    drops: [] as { x: number; y: number; r: number; run: number; vy: number; tail: number; life: number }[],
  }).current
  const H = size * 0.92

  const hit = (x: number, y: number) => {
    const dx = x - s.x
    const dy = y - s.y
    const u = dx * cos(s.a) + dy * sin(s.a)
    const v = dy * cos(s.a) - dx * sin(s.a)
    return abs(u) < size * 0.56 && v < 6 && v > -H * 1.5
  }
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    s.gx = s.x - x
    s.gy = s.y - y
    s.sv += 3
    return true
  }
  const fling = (x: number, y: number, vx: number, vy: number, r: number) => {
    if (s.air.length < 170) s.air.push({ x, y, vx, vy, r, life: 2 })
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const homeX = max(SIDE + size * 0.8, w * 0.26)
    const L = SIDE
    const Rt = w - SIDE
    const B = h - BELOW
    if (s.w !== w) {
      s.w = w
      s.x = homeX
      s.y = TOP
      s.drops = []
    }
    // ---- bucket
    if (s.held && !pointer.down) {
      s.held = false
      const v = hypot(pointer.vx, pointer.vy)
      if (s.full > 0.3) {
        // out it goes, the way the hand was moving; a gentle release just tips it over the card
        s.pour = 0.42
        s.dirX = abs(pointer.vx) > 60 ? Math.sign(pointer.vx) : s.x < w / 2 ? 1 : -1
        s.aim = clamp(0.12 + v / 4000, 0.12, 0.4)
      }
    }
    const tipped = s.pour > 0
    let lean = 0
    if (s.held) {
      const k = reduced ? 1 : min(1, dt * 26)
      const mx = clamp(pointer.x + s.gx, size * 0.6, w - size * 0.6) - s.x
      const my = clamp(pointer.y + s.gy, H * 1.55, B) - s.y
      s.x += mx * k
      s.y += my * k
      if (dt) {
        s.vx = (mx * k) / dt
        s.vy = (my * k) / dt
      }
      lean = clamp(s.vx * 0.0011, -0.6, 0.6)
      // a wild swing slops some over the rim
      if (!reduced && abs(s.vx) > 700 && s.full > 0.3 && rand() < 0.5) fling(s.x, s.y - H, s.vx * 0.5 + rand(-60, 60), rand(-220, -60), rand(2, 5))
    } else if (tipped) {
      s.pour = max(0, s.pour - (reduced ? 1 : dt))
      lean = s.dirX * 1.9
      const n = reduced ? 0 : Math.round(dt * 330 * clamp(amount, 0.4, 2))
      const mx = s.x + sin(s.a) * H
      const my = s.y - cos(s.a) * H
      for (let i = 0; i < n; i++) {
        // every blob is thrown at a spot on the card, further away for a harder throw
        const T = rand(0.42, 0.72)
        const X = clamp(s.x + s.dirX * w * s.aim + rand(-0.42, 0.42) * w, L + 8, Rt - 8)
        fling(mx + rand(-14, 14), my + rand(-14, 14), (X - mx) / T, (rand(TOP, B) - my) / T - 575 * T, rand(3, rand(7, 18)))
      }
      s.full = max(0, s.full - (reduced ? 1 : dt * 2.6))
      s.x += s.vx * dt * 0.4
      s.vx *= 1 - min(1, dt * 6)
      if (reduced) soak(w / 2, w, B)
    } else {
      // empty again: it hops home and fills up
      const k = reduced ? 1 : min(1, dt * 7)
      s.x += (homeX - s.x) * k
      s.y += (TOP - s.y) * k
      if (abs(s.y - TOP) + abs(s.x - homeX) < 3) s.full = reduced ? 1 : min(1, s.full + dt * 0.9)
    }
    s.va += ((lean - s.a) * (tipped ? 420 : 190) - s.va * (tipped ? 26 : 13)) * dt
    s.a = reduced ? 0 : s.a + s.va * dt
    s.sv += (-s.slosh * 130 - s.sv * 3 - s.va * 6) * dt
    s.slosh = reduced ? 0 : clamp(s.slosh + s.sv * dt, -0.5, 0.5)

    // ---- water in the air, then on the card
    for (const p of s.air) {
      const oy = p.y
      p.vy += 1150 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
      p.r *= 1 - 0.7 * dt // it breaks up as it flies
      const inside = p.x > L && p.x < Rt
      // it hits the face of the card after falling a little way past the edge
      if (inside && p.vy > 0 && p.y > TOP + (p.r * 53) % (B - TOP) && oy < B) {
        p.life = 0
        s.sheet = min(1, s.sheet + 0.03)
        s.sheetX = s.sheetX * 0.9 + p.x * 0.1 || p.x
        s.kv += 8
        if (s.drops.length < 130) s.drops.push({ x: p.x + rand(-14, 14), y: p.y, r: rand(1.6, 3) + p.r * 0.32, run: rand() < 0.4 ? rand(0.4, 2) : 0, vy: 0, tail: 0, life: 1 })
        if (t - s.told > 1.5) {
          s.told = t
          onSplash?.()
        }
      }
    }
    s.air = s.air.filter((p) => p.life > 0 && p.y < h + 20)
    s.sheet = max(0, s.sheet - dt * 0.75)

    // ---- the cursor wipes like a squeegee: test the whole stroke, not just the point
    const over = pointer.inside && !s.held && pointer.x > L && pointer.x < Rt && pointer.y > TOP && pointer.y < B
    if (over && s.wx >= 0) {
      const dx = pointer.x - s.wx
      const dy = pointer.y - s.wy
      const len = dx * dx + dy * dy
      if (len > 0.5) {
        for (const d of s.drops) {
          const u = clamp(((d.x - s.wx) * dx + (d.y - s.wy) * dy) / len, 0, 1)
          if (hypot(d.x - s.wx - dx * u, d.y - s.wy - dy * u) < 26) {
            if (rand() < 0.5) fling(d.x, d.y, dx * 9 + rand(-50, 50), -80 + dy * 6, d.r)
            d.life = 0
          }
        }
      }
    }
    s.wx = over ? pointer.x : -1
    s.wy = pointer.y
    for (const d of s.drops) {
      d.life -= reduced ? 0 : (dt / max(1, drying)) * (0.6 + d.r * 0.08)
      if (d.run > 0 && !reduced) {
        // heavy ones slide, in fits and starts, and swallow what they meet
        d.vy += (40 + d.r * 16 + sin(t * 5 + d.x) * 45 - d.vy) * dt * 3
        d.y += max(0, d.vy) * dt
        d.tail = min(46, d.tail + max(0, d.vy) * dt)
        d.run -= dt * 0.35
        for (const o of s.drops) {
          if (o !== d && o.life > 0 && !o.run && abs(o.x - d.x) < d.r + o.r && abs(o.y - d.y) < d.r + 2) {
            o.life = 0
            d.r = min(9, d.r + o.r * 0.12)
            d.run += 0.12
          }
        }
        if (d.y > B - 2) {
          d.life = 0
          fling(d.x, B + 2, 0, 20, d.r)
        }
      } else d.tail *= 1 - min(1, dt * 2)
    }
    s.drops = s.drops.filter((d) => d.life > 0)
    s.kv += (-s.knock * 420 - s.kv * 15) * dt
    s.knock = clamp(s.knock + s.kv * dt, -7, 7)
    if (host.current) host.current.style.transform = !reduced && abs(s.knock) > 0.05 ? `translateY(${s.knock.toFixed(2)}px)` : ''

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(L, TOP, Rt - L, B - TOP, 12)
    ctx.clip()
    if (s.sheet > 0.01) {
      // a curtain of water with a wavy front
      const front = TOP + (B - TOP) * min(1, (1.25 - s.sheet) * 1.7 + 0.2)
      const g = ctx.createLinearGradient(0, TOP, 0, front)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(1, water)
      ctx.globalAlpha = s.sheet * 0.7
      ctx.fillStyle = g
      ctx.beginPath()
      const half = Rt - L
      ctx.moveTo(s.sheetX - half, TOP)
      for (let i = 0; i <= 80; i++) {
        const k = i / 40 - 1
        ctx.lineTo(s.sheetX + k * half, front - k * k * 90 + sin(i * 0.55 + t * 5) * 7 + sin(i * 0.23 - t * 3) * 10)
      }
      ctx.lineTo(s.sheetX + half, TOP)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    for (const d of s.drops) bead(ctx, d.x, d.y, d.r, d.tail, clamp(d.life * 4, 0, 1))
    ctx.restore()
    pail(ctx, t)
    // all the blobs in one colour at a time, so they run together into one body of water
    for (const [size, off, c] of [[1.16, 0, `color-mix(in srgb,${water},#036 32%)`], [1, 0, water], [0.4, 0.35, 'rgba(255,255,255,.4)']] as const) {
      ctx.fillStyle = ctx.strokeStyle = c
      s.air.forEach((p, i) => {
        // strings of water join each blob to the ones thrown just before it
        for (const j of [1, 3]) {
          const q = s.air[i - j]
          if (off || !q || hypot(q.x - p.x, q.y - p.y) > (p.r + q.r) * 1.35) continue
          ctx.lineWidth = min(p.r, q.r) * 1.8 * size
          ctx.beginPath()
          ctx.moveTo(q.x, q.y)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
        }
        const k = 1 + min(0.8, hypot(p.vx, p.vy) / 800)
        ctx.beginPath()
        ctx.ellipse(p.x - off * p.r, p.y - off * p.r, p.r * size * k, (p.r * size) / k ** 0.5, atan2(p.vy, p.vx), 0, TAU)
        ctx.fill()
      })
    }
    return (
      !reduced &&
      (s.held || s.pour > 0 || s.full < 1 || !!s.air.length || !!s.drops.length || s.sheet > 0 || abs(s.a) + abs(s.va) * 0.1 > 0.004 || abs(s.slosh) + abs(s.sv) * 0.1 > 0.01 || abs(s.knock) + abs(s.kv) * 0.1 > 0.05)
    )
  }

  /** Reduced motion: the card is simply wet, without the flight. */
  const soak = (x: number, w: number, B: number) => {
    s.drops = Array.from({ length: 70 }, () => ({ x: x + rand(-0.5, 0.5) * (w - SIDE * 2), y: rand(TOP, B), r: rand(2, 6), run: 0, vy: 0, tail: 0, life: 1 }))
    onSplash?.()
  }

  const bead = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tail: number, o: number) => {
    ctx.globalAlpha = o
    if (tail > 2) {
      const g = ctx.createLinearGradient(0, y - tail, 0, y)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(200,235,255,.4)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.roundRect(x - r * 0.6, y - tail, r * 1.2, tail, r * 0.6)
      ctx.fill()
    }
    // a drop is a lens: dark rim above, bright below, a glint on the shoulder
    ctx.fillStyle = water
    ctx.globalAlpha = o * 0.4
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 1.12, 0, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = o
    const g = ctx.createLinearGradient(0, y - r, 0, y + r)
    g.addColorStop(0, 'rgba(0,25,60,.55)')
    g.addColorStop(0.55, 'rgba(255,255,255,.05)')
    g.addColorStop(1, 'rgba(255,255,255,.75)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(x - r * 0.3, y - r * 0.4, max(0.6, r * 0.24), 0, TAU)
    ctx.fill()
  }

  const pail = (ctx: CanvasRenderingContext2D, t: number) => {
    const W = size / 2
    const b = W * 0.72
    const lip = W * 0.26
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.a)
    // handle, up while carried and lying back otherwise
    ctx.strokeStyle = '#dfe5ee'
    ctx.lineWidth = 3.4
    ctx.beginPath()
    ctx.ellipse(0, -H, W * 0.98, s.held ? H * 0.55 : H * 0.34, 0, PI, TAU)
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.roundRect(-9, -H - (s.held ? H * 0.55 : H * 0.34) - 4, 18, 8, 4)
    ctx.fill()
    // inside, with the water sloshing
    ctx.beginPath()
    ctx.ellipse(0, -H, W, lip, 0, 0, TAU)
    ctx.fillStyle = bucket
    ctx.fill()
    ctx.fillStyle = 'rgba(30,0,40,.45)'
    ctx.fill()
    if (s.full > 0.03) {
      ctx.save()
      ctx.clip()
      ctx.translate(0, -H + (1 - s.full) * H * 0.5 + 3)
      ctx.rotate(s.slosh * 0.5)
      ctx.fillStyle = water
      ctx.beginPath()
      ctx.ellipse(0, 0, W * 0.95, lip * 0.85 + sin(t * 20) * abs(s.slosh) * 6, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.5)'
      ctx.beginPath()
      ctx.ellipse(-W * 0.3, -2, W * 0.3, 2.4, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    ctx.beginPath()
    ctx.moveTo(-W, -H)
    ctx.ellipse(0, -H, W, lip, 0, PI, 0, true)
    ctx.lineTo(b, -3)
    ctx.quadraticCurveTo(0, 7, -b, -3)
    ctx.closePath()
    ctx.fillStyle = bucket
    ctx.fill()
    const g = ctx.createLinearGradient(-W, 0, W, 0)
    g.addColorStop(0, 'rgba(50,0,50,.35)')
    g.addColorStop(0.25, 'rgba(255,255,255,.5)')
    g.addColorStop(0.45, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(50,0,50,.45)')
    ctx.fillStyle = g
    ctx.fill()
    // two pressed bands and a rolled rim
    ctx.lineWidth = 2
    for (const [k, c] of [[0.3, 'rgba(255,255,255,.35)'], [0.34, 'rgba(50,0,50,.25)'], [0.62, 'rgba(255,255,255,.35)'], [0.66, 'rgba(50,0,50,.25)']] as const) {
      const r = W + (b - W) * k
      ctx.strokeStyle = c
      ctx.beginPath()
      ctx.ellipse(0, -H * (1 - k), r - 1, lip * 0.8, 0, 0.12, PI - 0.12)
      ctx.stroke()
    }
    ctx.strokeStyle = bucket
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(0, -H, W, lip, 0, 0, PI)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.55)'
    ctx.lineWidth = 2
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

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      <div ref={host}>{children}</div>
    </AnticHost>
  )
}
