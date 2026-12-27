import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PookalamRingBuilderProps extends AnticProps {
  /** What sits in the middle: an avatar, a logo, a number. */
  children?: ReactNode
  /** One basket of petals per colour. */
  petalColors?: string[]
  /** Rings in a finished carpet. Default 8. */
  rings?: number
  /** Rings already laid when it appears. Default 3. */
  startRings?: number
  /** Radius left free in the middle for your content, in px. Default 34. */
  hole?: number
  /** Width of one ring in px. Default 12. */
  ringWidth?: number
  /** Colour of the baskets. Default `"#b9834a"`. */
  basketColor?: string
  /** Called when the last ring is complete. */
  onComplete?: () => void
  className?: string
  style?: CSSProperties
}

interface Petal {
  ring: number
  a: number // place on the ring
  x: number
  y: number
  vx: number
  vy: number
  turn: number
  c: string
  /** Seconds until it leaves the basket, then 0..1 on its way, then 1 when laid. */
  wait: number
  fly: number
  sx: number
  sy: number
  /** Swept away: seconds left before it is gone. */
  gone: number
}

const PETALS = ['#ff8a1f', '#ffd12e', '#e8317a', '#fff6e8', '#8a3ffc']
const MAX = 620
const SIDE = 60 // canvas reach to the left and right, for flying petals
const ROW = 74 // height of the row of baskets

/**
 * A flower carpet around whatever you put in the middle. Tap a basket and its
 * petals pour out and lay the next ring. Sweep through the carpet with the
 * button held and the petals scatter; tap a basket to lay the gaps again.
 */
export function PookalamRingBuilder({
  children,
  petalColors = PETALS,
  rings = 8,
  startRings = 3,
  hole = 34,
  ringWidth = 12,
  basketColor = '#b9834a',
  onComplete,
  className,
  style,
  ...schedule
}: PookalamRingBuilderProps) {
  const enabled = useEnabled(schedule)
  const hues = petalColors.length ? petalColors : PETALS
  const total = clamp(Math.round(rings), 1, 12)
  const D = Math.round((hole + total * ringWidth + 8) * 2)
  const s = useRef({
    petals: [] as Petal[],
    key: '',
    sweep: false,
    px: 0,
    py: 0,
    bloom: 0,
    full: false,
    sprites: new Map<string, HTMLCanvasElement>(),
    shake: [] as number[],
  }).current

  /** Four shapes, one per kind of ring: blossom, pointed petal, leaf-like fold, bud. */
  const sprite = (c: string, kind: number) => {
    const key = c + kind
    let k = s.sprites.get(key)
    if (k) return k
    if (s.sprites.size > 60) s.sprites.clear()
    k = document.createElement('canvas')
    k.width = k.height = 60
    const g = k.getContext('2d')!
    g.translate(30, 30)
    g.fillStyle = c
    g.strokeStyle = 'rgba(60,0,30,.3)'
    g.lineWidth = 2
    if (kind === 0) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU
        g.beginPath()
        g.arc(Math.cos(a) * 14, Math.sin(a) * 14, 10, 0, TAU)
        g.fill()
        g.stroke()
      }
      g.beginPath()
      g.arc(0, 0, 11, 0, TAU)
      g.fill()
      g.fillStyle = 'rgba(80,20,0,.25)'
      g.fill()
    } else {
      const wide = [0, 15, 11, 20][kind]
      g.beginPath()
      g.moveTo(27, 0)
      g.bezierCurveTo(10, -wide, -18, -wide, -26, 0)
      g.bezierCurveTo(-18, wide, 10, wide, 27, 0)
      g.fill()
      g.stroke()
      g.fillStyle = 'rgba(255,255,255,.28)'
      g.beginPath()
      g.moveTo(24, 0)
      g.bezierCurveTo(10, -wide, -18, -wide, -26, 0)
      g.fill()
    }
    s.sprites.set(key, k)
    return k
  }

  const place = (p: Petal, W: number) => {
    const r = hole + (p.ring + 0.5) * ringWidth
    return [W / 2 + Math.cos(p.a) * r, D / 2 + Math.sin(p.a) * r] as const
  }
  const slots = (ring: number) => Math.min(80, Math.round((TAU * (hole + (ring + 0.5) * ringWidth)) / (ringWidth * [0.92, 0.7, 0.62, 0.95][ring % 4])))
  const basketAt = (i: number, W: number) => {
    const step = Math.min(66, (W - SIDE * 2) / hues.length)
    return [W / 2 + (i - (hues.length - 1) / 2) * step, D + ROW - 22] as const
  }

  /** Lay the first ring that is missing petals. */
  const lay = (color: number, W: number, instant = false) => {
    if (s.full) {
      // carpet finished: sweep it up and start a fresh one
      for (const p of s.petals) push(p, (p.x - W / 2) * rand(2, 5), (p.y - D / 2) * rand(2, 5))
      s.full = false
    }
    for (let ring = 0; ring < total; ring++) {
      const n = slots(ring)
      const free: number[] = []
      for (let i = 0; i < n; i++) {
        if (!s.petals.some((p) => p.ring === ring && !p.gone && Math.abs(p.a - (i / n) * TAU) < 0.001)) free.push(i)
      }
      if (free.length < n * 0.08) continue
      const [bx, by] = basketAt(color, W)
      free.forEach((i, k) => {
        if (s.petals.length >= MAX) s.petals.splice(s.petals.findIndex((p) => p.gone), 1)
        const p: Petal = { ring, a: (i / n) * TAU, x: bx, y: by, vx: 0, vy: 0, turn: 0, c: hues[color % hues.length], wait: instant ? 0 : (k / free.length) * 0.7, fly: instant ? 1 : 0, sx: bx + rand(-10, 10), sy: by - 6, gone: 0 }
        if (instant) [p.x, p.y] = place(p, W)
        s.petals.push(p)
      })
      s.shake[color] = instant ? 0 : 1
      return
    }
  }
  const push = (p: Petal, vx: number, vy: number) => {
    p.vx = vx
    p.vy = vy
    if (!p.gone) p.gone = rand(0.9, 1.6)
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced, readColor }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const key = [Math.round(w), D, total, ringWidth, hole].join()
    if (s.key !== key) {
      const first = !s.key
      s.key = key
      if (first) for (let i = 0; i < Math.min(startRings, total); i++) lay([1, 2, 0][i % 3] % hues.length, w, true)
      s.petals = s.petals.filter((p) => p.ring < total && !p.gone)
      for (const p of s.petals) if (p.fly === 1) [p.x, p.y] = place(p, w)
    }
    ctx.clearRect(0, 0, w, h)
    const cx = w / 2
    const cy = D / 2

    /* chalk outline of the rings still to come */
    ctx.strokeStyle = 'rgba(140,150,175,.35)'
    ctx.setLineDash([2, 6])
    ctx.lineCap = 'round'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let i = 1; i <= total; i++) {
      const r = hole + i * ringWidth
      ctx.moveTo(cx + r, cy)
      ctx.arc(cx, cy, r, 0, TAU)
    }
    ctx.stroke()
    ctx.setLineDash([])

    if (s.sweep && !pointer.down) s.sweep = false
    const dx = pointer.x - s.px
    const dy = pointer.y - s.py
    const d2 = dx * dx + dy * dy
    const nudge = pointer.inside && d2 > 0 && d2 < 4e4
    let busy = s.sweep
    if (s.bloom > 0) s.bloom -= dt * 0.9
    for (let i = s.petals.length - 1; i >= 0; i--) {
      const p = s.petals[i]
      const [hx, hy] = place(p, w)
      let size = ringWidth * 1.18
      if (p.gone) {
        p.gone -= dt
        const k = Math.exp(-dt * 3.2)
        p.vx *= k
        p.vy *= k
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.turn += p.vx * dt * 0.06
        size *= clamp(Math.min(p.gone * 2.5, p.x / 24, (w - p.x) / 24, (p.y + 6) / 24, (h - p.y) / 24), 0, 1)
        if (p.gone <= 0 || reduced) {
          s.petals.splice(i, 1)
          continue
        }
        busy = true
      } else if (p.fly < 1) {
        busy = true
        if (reduced) p.fly = 1
        else if (p.wait > 0) {
          p.wait -= dt
          continue
        } else p.fly = Math.min(1, p.fly + dt * 1.9)
        const e = 1 - (1 - p.fly) ** 3
        p.x = p.sx + (hx - p.sx) * e
        p.y = p.sy + (hy - p.sy) * e - Math.sin(p.fly * Math.PI) * 46
        p.turn = (1 - p.fly) * 7
        size *= 1 + Math.sin(p.fly * Math.PI) * 0.5
        if (p.fly === 1 && !s.full && s.petals.every((o) => o.gone || o.fly === 1)) finish()
      } else {
        // the pointer brushes petals aside; held down, it sweeps them away
        if (nudge || s.sweep) {
          const u = clamp(((p.x - s.px) * dx + (p.y - s.py) * dy) / (d2 || 1), 0, 1)
          const qx = p.x - s.px - dx * u
          const qy = p.y - s.py - dy * u
          const q = Math.hypot(qx, qy)
          if (s.sweep && q < 21) {
            push(p, pointer.vx * rand(0.3, 0.8) + (qx / (q || 1)) * 150, pointer.vy * rand(0.3, 0.8) + (qy / (q || 1)) * 150)
            s.full = false
          } else if (!reduced && q < 16) {
            p.vx += (qx / (q || 1)) * 26
            p.vy += (qy / (q || 1)) * 26
          }
        }
        if (!reduced) {
          p.vx += ((hx - p.x) * 90 - p.vx * 12) * dt
          p.vy += ((hy - p.y) * 90 - p.vy * 12) * dt
          p.x += p.vx * dt
          p.y += p.vy * dt
          if (Math.abs(p.vx) + Math.abs(p.vy) > 1.5) busy = true
        }
        if (s.bloom > 0) {
          // finished: a wave runs out through the rings
          busy = true
          const k = Math.sin(clamp((1.6 - s.bloom) * 3.4 - p.ring * 0.32, 0, 1) * Math.PI)
          size *= 1 + k * 0.75
          p.turn = k * 1.2
        }
      }
      const kind = p.ring % 4
      const len = kind === 0 ? size : size * 1.15
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a + p.turn + (kind === 2 ? 0.75 : 0))
      ctx.drawImage(sprite(readColor(p.c), kind), -len / 2, -len / 2, len, len)
      ctx.restore()
    }

    /* woven baskets heaped with petals */
    for (let i = 0; i < hues.length; i++) {
      const [bx, by] = basketAt(i, w)
      const k = (s.shake[i] = Math.max(0, (s.shake[i] ?? 0) - dt * 1.4))
      if (k > 0) busy = true
      ctx.save()
      ctx.translate(bx, by)
      if (!reduced) ctx.rotate(Math.sin(t * 26) * 0.12 * k)
      for (let j = 0; j < 17; j++) {
        const row = j < 8 ? 0 : j < 14 ? 1 : 2
        const m = [8, 6, 3][row]
        const q = j - [0, 8, 14][row] - (m - 1) / 2
        ctx.save()
        ctx.translate(q * 5.4, -7 - row * 5 - Math.cos(q * 0.4) * 2)
        ctx.rotate(j * 2.3)
        ctx.drawImage(sprite(readColor(hues[i]), j % 2), -8, -8, 16, 16)
        ctx.restore()
      }
      ctx.beginPath()
      ctx.moveTo(-25, -7)
      ctx.quadraticCurveTo(0, 1, 25, -7)
      ctx.quadraticCurveTo(23, 17, 11, 18)
      ctx.lineTo(-11, 18)
      ctx.quadraticCurveTo(-23, 17, -25, -7)
      ctx.fillStyle = basketColor
      ctx.fill()
      ctx.save()
      ctx.clip()
      for (let y = 0; y < 4; y++) {
        for (let x = -5; x < 5; x++) {
          ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.2)' : 'rgba(50,20,0,.25)'
          ctx.fillRect(x * 5.5, -5 + y * 6 - x * x * 0.1, 5, 5.2)
        }
      }
      ctx.restore()
      ctx.strokeStyle = basketColor
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(-25, -7)
      ctx.quadraticCurveTo(0, 1, 25, -7)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.35)'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.restore()
    }
    s.px = pointer.x
    s.py = pointer.y
    return !reduced && busy
  }
  const finish = () => {
    for (let r = 0; r < total; r++) if (s.petals.filter((p) => p.ring === r && !p.gone).length < slots(r) * 0.92) return
    s.full = true
    s.bloom = 1.6
    onComplete?.()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const button: CSSProperties = { position: 'absolute', border: 0, padding: 0, background: 'none', touchAction: 'none' }

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, 0, SIDE]} className={className} style={{ width: Math.max(D, 300), maxWidth: '100%', ...style }}>
      <div
        onPointerDown={(e) => {
          if (e.button) return
          s.sweep = true
        }}
        onMouseDown={(e) => e.preventDefault()}
        style={{ height: D, display: 'grid', placeItems: 'center', touchAction: 'none' }}
      >
        <div onPointerDown={(e) => e.stopPropagation()} style={{ position: 'relative', zIndex: 2 }}>{children}</div>
      </div>
      <div style={{ height: ROW, position: 'relative', zIndex: 2 }}>
        {enabled &&
          hues.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Lay a ring from basket ${i + 1} of ${hues.length}`}
              onClick={() => {
                lay(i, ref.current!.clientWidth)
                wake()
              }}
              style={{ ...button, width: 54, height: 52, bottom: 0, cursor: 'pointer', left: `calc(50% + ${i - (hues.length - 1) / 2} * min(66px, 100% / ${hues.length}) - 27px)` }}
            />
          ))}
      </div>
    </AnticHost>
  )
}
