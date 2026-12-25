import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface WipeFoggyPaneProps extends AnticProps {
  /** The card, image or panel that mists over. */
  children: ReactNode
  /** Fog colour. Default a pale blue-grey; go darker on light pages. */
  color?: string
  /** How opaque the fog is, 0 to 1. Default 0.88. */
  density?: number
  /** Radius of the fingertip, in px. Default 20. */
  brush?: number
  /** Seconds until a wiped streak has misted over again. Default 7. */
  refog?: number
  /** Corner radius of the fog, in px, to match the wrapped element. Default 12. */
  radius?: number
  /** Start with a small finger-drawn smiley so people get the idea. Default true. */
  doodle?: boolean
  className?: string
  style?: CSSProperties
}

interface Drip {
  x: number
  top: number
  y: number
  end: number
  v: number
  born: number
}

const MAX_DABS = 900
const MAX_DRIPS = 10

/** How much of a wipe is left: clear for a while, then the mist creeps back. */
const left = (age: number, refog: number) => clamp((1 - age / refog) / 0.65, 0, 1)
/** Cheap repeatable noise in [0, 1) for the condensation specks. */
const speck = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}

/**
 * Whatever you wrap mists over like a cold window. Moving the cursor (or a
 * finger) across it wipes clear streaks you can doodle with; drops run down
 * from them, and the fog slowly returns.
 */
export function WipeFoggyPane({
  children,
  color = '#c9d6e4',
  density = 0.88,
  brush = 20,
  refog = 7,
  radius = 12,
  doodle = true,
  className,
  style,
  ...schedule
}: WipeFoggyPaneProps) {
  const enabled = useEnabled(schedule)
  const s = (useRef<ReturnType<typeof init> | null>(null).current ??= init())

  /** One fingertip-sized clear spot. The oldest is forgotten when the ring is full. */
  const dab = (x: number, y: number, born: number) => {
    const i = (s.head + s.n) % MAX_DABS
    if (s.n < MAX_DABS) s.n++
    else s.head = (s.head + 1) % MAX_DABS
    s.xs[i] = x
    s.ys[i] = y
    s.born[i] = born
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 2 || h < 2) return
    const { xs, ys, born, drips } = s
    s.fog = reduced ? 1 : Math.min(1, s.fog + dt / 1.4)
    const mist = s.fog * s.fog * (3 - 2 * s.fog)
    const step = Math.max(3, brush * 0.42)

    /* a smiley someone left on the glass */
    if (!s.drawn) {
      s.drawn = true
      if (doodle && !reduced && w > 150 && h > 120) {
        const k = clamp(Math.min(w / 300, h / 180), 0.6, 1.2)
        const later = t + 2.5
        for (let a = 0.16; a < 0.85; a += 0.045) dab(w / 2 + Math.cos(a * Math.PI) * 40 * k, h / 2 - 8 * k + Math.sin(a * Math.PI) * 40 * k, later)
        for (let i = 0; i < 6; i++) dab(w / 2 + (i & 1 ? 23 : -23) * k, h / 2 - 28 * k + (i >> 1) * 2, later)
      }
    }

    /* the fingertip: lay dabs along the path since the last frame */
    const px = pointer.x
    const py = pointer.y
    if (s.fog > 0.3) {
      let d = Math.hypot(px - s.lx, py - s.ly)
      if (d >= step) {
        const now = performance.now()
        // a big jump after a pause is a new touch somewhere else: start a new stroke there
        if (d > 120 && now - s.at > 100) {
          s.lx = px
          s.ly = py
          d = 0
        }
        s.at = now
        // the stroke may start or end outside the pane; only the part on the glass counts
        const n = Math.min(300, Math.ceil(d / step)) || 1
        for (let i = 1; i <= n; i++) {
          const x = lerp(s.lx, px, i / n)
          const y = lerp(s.ly, py, i / n)
          if (x > -brush && y > -brush && x < w + brush && y < h + brush) dab(x, y, t)
        }
        if (!reduced && pointer.inside && drips.length < MAX_DRIPS && py < h - 30 && Math.random() < 0.035 * n) {
          const top = py + brush * 0.4
          drips.push({ x: px + rand(-0.5, 0.5) * brush, top, y: top, end: Math.min(h - 4, top + rand(24, 130)), v: rand(30, 80), born: t })
        }
        s.lx = px
        s.ly = py
      }
    }

    /* the fog */
    ctx.clearRect(0, 0, w, h)
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(0, 0, w, h, radius)
    else ctx.rect(0, 0, w, h)
    ctx.globalAlpha = clamp(density, 0, 1) * mist
    ctx.fillStyle = color
    ctx.fill()
    if (!s.sheen || s.sw !== w || s.sh !== h) {
      const g = ctx.createLinearGradient(0, 0, w * 0.6, h)
      g.addColorStop(0, 'rgba(255,255,255,.24)')
      g.addColorStop(0.5, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(255,255,255,.1)')
      s.sheen = g
      s.sw = w
      s.sh = h
    }
    ctx.fillStyle = s.sheen
    ctx.fill()
    // fine condensation
    ctx.beginPath()
    for (let i = Math.min(160, (w * h) / 700) | 0; i > 0; i--) {
      const x = 7 + speck(i) * (w - 14)
      const y = 7 + speck(i + 0.5) * (h - 14)
      const r = 0.5 + speck(i + 0.25) * 1.1
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, TAU)
    }
    ctx.fillStyle = '#fff'
    ctx.globalAlpha = 0.2 * mist
    ctx.fill()

    /* wipes rub the fog out; overlapping dabs make the middle of a streak last longest */
    ctx.globalCompositeOperation = 'destination-out'
    if (!s.tip || s.tipR !== brush) {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, brush)
      g.addColorStop(0, '#000')
      g.addColorStop(0.45, '#000')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      s.tip = g
      s.tipR = brush
    }
    ctx.fillStyle = s.tip
    while (!reduced && s.n && t - born[s.head] >= refog) {
      s.head = (s.head + 1) % MAX_DABS
      s.n--
    }
    for (let j = 0; j < s.n; j++) {
      const i = (s.head + j) % MAX_DABS
      const f = reduced ? 1 : left(t - born[i], refog)
      if (f <= 0) continue
      ctx.globalAlpha = f
      ctx.translate(xs[i], ys[i])
      ctx.fillRect(-brush, -brush, brush * 2, brush * 2)
      ctx.translate(-xs[i], -ys[i])
    }

    /* drops run down from the wipes and leave thin clear trails */
    ctx.fillStyle = ctx.strokeStyle = '#000'
    ctx.lineWidth = 2.2
    ctx.lineCap = 'round'
    for (let i = drips.length - 1; i >= 0; i--) {
      const d = drips[i]
      const f = left(t - d.born, refog)
      if (f <= 0) {
        drips[i] = drips[drips.length - 1]
        drips.pop()
        continue
      }
      d.y = Math.min(d.end, d.y + d.v * dt * clamp((d.end - d.y) / 24, 0.12, 1))
      ctx.globalAlpha = f
      ctx.beginPath()
      ctx.moveTo(d.x, d.top)
      ctx.lineTo(d.x, d.y)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(d.x, d.y, 2.4, 0, TAU)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1

    // under reduced motion wipes simply stay; otherwise run until the pane is fully misted again
    return !reduced && (s.fog < 1 || s.n > 0 || drips.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} className={className} style={{ touchAction: 'pan-y', ...style }}>
      {children}
    </AnticHost>
  )
}

function init() {
  return {
    xs: new Float32Array(MAX_DABS),
    ys: new Float32Array(MAX_DABS),
    born: new Float32Array(MAX_DABS),
    head: 0,
    n: 0,
    lx: -1e4,
    ly: -1e4,
    at: 0,
    fog: 0,
    drawn: false,
    drips: [] as Drip[],
    sheen: null as CanvasGradient | null,
    sw: 0,
    sh: 0,
    tip: null as CanvasGradient | null,
    tipR: 0,
  }
}
