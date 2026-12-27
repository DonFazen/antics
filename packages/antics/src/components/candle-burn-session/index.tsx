import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CandleBurnSessionProps extends AnticProps {
  /** The input or card the candle stands on. */
  children: ReactNode
  /** Which top corner it stands near. Default "right". */
  side?: 'left' | 'right'
  /** Minutes of burning until it is down to a stub. Default 30. */
  minutes?: number
  /** Height of a fresh candle, in px. Default 36. */
  height?: number
  /** Wax colour. Default a warm cream; use something deeper on light pages. */
  wax?: string
  /** Flame and glow colour, any opaque CSS colour. Default a candle orange. */
  flame?: string
  /** Cursor speed, in px/s, that blows it out when passing close. Default 800. */
  blow?: number
  /** Start lit. Default true. */
  defaultLit?: boolean
  /** Called when it is blown out or relit. */
  onLitChange?: (lit: boolean) => void
  className?: string
  style?: CSSProperties
}

interface Bead {
  /** Which side of the candle, then where it started, is now and will stop (px above the base). */
  x: number
  top: number
  y: number
  to: number
}

const SIDE = 30
const DRIP_X = [-8, 5, 12]
const DRIP_LEN = [12, 20, 8]
const ORANGE = '#ffb347'

/**
 * A candle on the corner of whatever you wrap. It flickers, burns down over
 * the session and drips wax over the edge. Swipe the cursor past quickly to
 * blow it out; click the wick to light it again.
 */
export function CandleBurnSession({
  children,
  side = 'right',
  minutes = 30,
  height = 36,
  wax = '#f1e7d2',
  flame = ORANGE,
  blow = 800,
  defaultLit = true,
  onLitChange,
  className,
  style,
  ...schedule
}: CandleBurnSessionProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    on: false,
    lit: false,
    /** Flame size 0 to 1, how far it leans, how much is burnt, wisp and just-lit timers. */
    a: 0,
    lean: 0,
    burn: 0.1,
    smoke: 0,
    fresh: 0,
    next: 3,
    wasDown: false,
    px: -1e4,
    py: -1e4,
    beads: [] as Bead[],
    glow: null as CanvasGradient | null,
    glowOf: '',
  }).current
  const air = height + 58 // room for the whole glow, so it has no cut edge

  const draw = ({ ctx, w, h, dt, t, pointer, reduced, readColor }: Frame) => {
    if (w < 2 || h < 2) return
    const beads = s.beads
    if (!s.on) {
      s.on = true
      s.lit = defaultLit
      s.a = defaultLit ? 1 : 0
    }
    const g = air
    const cx = side === 'left' ? SIDE + 22 : w - SIDE - 22
    const tall = height * (1 - 0.7 * s.burn)
    const wy = g - tall - 5
    // how close the cursor came to the flame on its way here from the last frame
    const ex = pointer.x - s.px
    const ey = pointer.y - s.py
    const u = clamp(((cx - s.px) * ex + (wy - 6 - s.py) * ey) / (ex * ex + ey * ey || 1), 0, 1)
    const near = Math.hypot(pointer.x - cx, pointer.y - wy + 6)
    const pass = Math.hypot(s.px + ex * u - cx, s.py + ey * u - wy + 6)
    s.px = pointer.x
    s.py = pointer.y

    /* click the wick to light it; a fast pass close by blows it out */
    if (pointer.down && !s.wasDown && !s.lit && near < 26) {
      s.lit = true
      s.fresh = 0.9
      if (onLitChange) onLitChange(true)
    }
    s.wasDown = pointer.down
    if (s.lit && s.fresh <= 0 && pass < 52 && Math.hypot(pointer.vx, pointer.vy) > blow) {
      s.lit = false
      s.smoke = 1.8
      if (onLitChange) onLitChange(false)
    }
    let f = 0
    if (reduced) {
      s.a = s.lit ? 1 : 0
      s.smoke = s.fresh = 0
    } else {
      f = Math.sin(t * 13) * 0.5 + Math.sin(t * 7.3 + 1) * 0.3 + Math.sin(t * 23.7) * 0.2
      s.a += ((s.lit ? 1 : 0) - s.a) * Math.min(1, dt * (s.lit ? 6 : 14))
      s.lean += ((near < 90 ? clamp(pointer.vx / 700, -1, 1) : 0) - s.lean) * Math.min(1, dt * 9)
      s.smoke = Math.max(0, s.smoke - dt)
      s.fresh = Math.max(0, s.fresh - dt)
      if (s.lit) {
        s.burn = Math.min(1, s.burn + dt / (minutes * 60))
        s.next -= dt
        if (s.next <= 0) {
          // a bead of wax spills over the rim and runs down the side
          s.next = rand(5, 10)
          if (beads.length < 6) beads.push({ x: Math.random() < 0.5 ? -6 : 6, top: tall - 1, y: tall - 1, to: rand(0, tall * 0.7) })
        }
      }
    }
    const a = s.a

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'

    /* glow: one unit-radius gradient, scaled and placed */
    if (a > 0.02) {
      if (!s.glow || s.glowOf !== readColor(flame)) {
        ctx.fillStyle = ORANGE
        ctx.fillStyle = flame // an unusable colour is ignored and the default stays
        const c = ctx.fillStyle
        const hex = typeof c === 'string' && c[0] === '#' ? c : ORANGE
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        gr.addColorStop(0, hex + '70')
        gr.addColorStop(0.35, hex + '2c')
        gr.addColorStop(1, hex + '00')
        s.glow = gr
        s.glowOf = readColor(flame)
      }
      const r = 52 * (0.92 + 0.08 * f)
      ctx.save()
      ctx.globalAlpha = a * (0.85 + 0.15 * f)
      ctx.translate(cx + s.lean * 4, wy - 8)
      ctx.scale(r, r)
      ctx.fillStyle = s.glow
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }

    /* wax: a pool at the foot, drips over the edge, then the candle itself */
    const pool = Math.min(1, s.burn * 2.5 + 0.15)
    ctx.fillStyle = ctx.strokeStyle = wax
    ctx.beginPath()
    ctx.ellipse(cx, g, 8 + pool * 7, 1.8 + pool * 1.6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 3.4
    ctx.beginPath()
    for (let i = 0; i < 3; i++) {
      const len = DRIP_LEN[i] * clamp(pool * 1.6 - i * 0.35, 0, 1)
      if (len > 0.5) {
        ctx.moveTo(cx + DRIP_X[i], g)
        ctx.lineTo(cx + DRIP_X[i], g + len)
      }
    }
    ctx.stroke()
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(cx - 6, g - tall, 12, tall, [3, 3, 0, 0])
    else ctx.rect(cx - 6, g - tall, 12, tall)
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.14)'
    ctx.fillRect(cx + 2, g - tall + 1, 4, tall - 1)
    ctx.beginPath()
    for (let i = beads.length - 1; i >= 0; i--) {
      const b = beads[i]
      if (b.to > tall - 2) {
        beads.splice(i, 1)
        continue
      }
      if (!reduced) b.y = Math.max(b.to, b.y - dt * 10 * clamp((b.y - b.to) / 8, 0.15, 1))
      ctx.moveTo(cx + b.x, g - Math.min(b.top, tall - 2))
      ctx.lineTo(cx + b.x, g - Math.min(b.y, tall - 2))
    }
    // a soft edge first, so runs show up against wax of the same colour
    ctx.strokeStyle = 'rgba(70,40,10,.38)'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.strokeStyle = wax
    ctx.lineWidth = 2.6
    ctx.stroke()

    /* wick, with an ember for a moment after it goes out */
    ctx.strokeStyle = '#4a3a30'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(cx, g - tall)
    ctx.lineTo(cx + s.lean * 1.5, wy)
    ctx.stroke()
    if (s.smoke > 0) {
      const q = 1 - s.smoke / 1.8
      ctx.fillStyle = '#ff7a3c'
      ctx.globalAlpha = 1 - q
      ctx.fillRect(cx + s.lean * 1.5 - 1, wy - 1, 2, 2)
      // a wisp of smoke that climbs, wanders and thins
      ctx.strokeStyle = '#aab3c2'
      ctx.globalAlpha = (1 - q) * 0.55
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx, wy)
      for (let k = 1; k <= 12; k++) ctx.lineTo(cx + Math.sin(k * 0.8 + t * 4) * k * 0.45 + q * k * 0.5, wy - k * 3.2 * Math.min(1, q * 3 + 0.2))
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    /* flame: an orange teardrop with a pale core, leaning with the draught */
    if (a > 0.02) {
      for (let k = 1; k > 0.4; k -= 0.5) {
        const tip = 16 * a * (1 + 0.1 * f + s.fresh * 0.5) * k
        const wide = 4.8 * k * (0.6 + 0.4 * a)
        const off = (s.lean * 0.75 + f * 0.06) * tip
        const by = wy + 1
        ctx.fillStyle = k < 1 ? '#fff6cf' : flame
        ctx.beginPath()
        ctx.moveTo(cx, by)
        ctx.bezierCurveTo(cx - wide * 1.6, by - tip * 0.15, cx - wide * 0.4 + off * 0.5, by - tip * 0.65, cx + off, by - tip)
        ctx.bezierCurveTo(cx + wide * 0.4 + off * 0.5, by - tip * 0.65, cx + wide * 1.6, by - tip * 0.15, cx, by)
        ctx.fill()
      }
    }

    return !reduced && (s.lit || s.smoke > 0 || a > 0.01)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[air, SIDE, 28, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
