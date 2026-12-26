import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ElasticTailCursorProps extends AnticProps {
  /** The area the tail lives in. */
  children: ReactNode
  /** Bead colours, repeated along the string. */
  colors?: string[]
  /** What hangs on the end. Default `'star'`. */
  charm?: 'star' | 'heart' | 'ball'
  /** Colour of the charm. */
  charmColor?: string
  /** Number of beads, 4 to 30. Default 14. */
  beads?: number
  /** Size of a bead in px. Default 13. */
  size?: number
  /** Downward pull in px/s². Default 2200. */
  gravity?: number
  /** CSS selector for the elements (inside the area) the tail drapes over. */
  surfaces?: string
  className?: string
  style?: CSSProperties
}

const MAX = 32
const MAX_BOXES = 30
const COLORS = ['#ff6b6b', '#ffd166', '#4ecdc4', '#6c8cff', '#f78fd3']
const SURFACES = '[data-solid], button, input, textarea, select'

/**
 * A string of beads tied to your pointer. It swings with real weight, hangs
 * over the edges of buttons and cards, wraps round their corners and cracks
 * like a whip. Leave the area and it drops, and lies where it landed.
 */
export function ElasticTailCursor({
  children,
  colors = COLORS,
  charm = 'star',
  charmColor = '#ffc93c',
  beads = 14,
  size = 13,
  gravity = 2200,
  surfaces = SURFACES,
  className,
  style,
  ...schedule
}: ElasticTailCursorProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    x: new Float64Array(MAX),
    y: new Float64Array(MAX),
    ox: new Float64Array(MAX),
    oy: new Float64Array(MAX),
    /** Boxes each bead may pass through: the ones it was in when the pointer was inside them. */
    free: new Int32Array(MAX),
    box: [] as number[][],
    scanned: -1e9,
    n: 0,
    w: 0,
    h: 0,
    held: false,
    calm: 0,
    crack: 0,
    cx: 0,
    cy: 0,
    tip: 0,
  }).current

  const scan = (canvas: HTMLCanvasElement) => {
    s.box.length = 0
    let found: Element[] = []
    try {
      found = [...hostRef.current!.querySelectorAll(surfaces)].slice(0, MAX_BOXES)
    } catch {
      // not a valid selector: the tail hangs free
    }
    const c = canvas.getBoundingClientRect()
    for (const el of found) {
      const r = el.getBoundingClientRect()
      s.box.push([r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top])
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 20 || h < 20) return false // hidden for now: keep everything where it is
    const { x, y, ox, oy, free, box } = s
    const n = clamp(Math.round(beads), 2, MAX - 2) + 1 // the last one is the charm
    const R = size / 2
    const gap = size * 1.08
    const heavy = size * 1.15 // radius of the charm
    const now = performance.now()
    if (now - s.scanned > 150 || w !== s.w || h !== s.h) {
      scan(canvas)
      s.scanned = now
    }

    const step = (q: number, head: boolean, px: number, py: number) => {
      if (head) {
        x[0] = px
        y[0] = py
        for (let b = 0; b < box.length; b++) {
          const [l, t, r, d] = box[b]
          if (px > l && px < r && py > t && py < d) for (let i = 0; i < n; i++) if (x[i] > l && x[i] < r && y[i] > t && y[i] < d) free[i] |= 1 << b
        }
      }
      for (let i = head ? 1 : 0; i < n; i++) {
        const k = Math.exp(-q * (i === n - 1 ? 1.6 : 2.6))
        const vx = clamp((x[i] - ox[i]) * k, -16, 16)
        const vy = clamp((y[i] - oy[i]) * k, -16, 16)
        ox[i] = x[i]
        oy[i] = y[i]
        x[i] += vx
        y[i] += vy + gravity * q * q
      }
      for (let it = 0; it < 12; it++) {
        for (let i = 1; i < n; i++) {
          const rest = i === n - 1 ? R + heavy : gap
          const dx = x[i] - x[i - 1]
          const dy = y[i] - y[i - 1]
          const d = Math.hypot(dx, dy) || 1
          if (d < rest) continue
          const share = i === 1 && head ? 0 : i === n - 1 ? 0.8 : 0.5
          const e = ((d - rest) / d) * 0.9
          x[i - 1] += dx * e * share
          y[i - 1] += dy * e * share
          x[i] -= dx * e * (1 - share)
          y[i] -= dy * e * (1 - share)
        }
        for (let i = head ? 1 : 0; i < n; i++) {
          const r = i === n - 1 ? heavy * 0.8 : R
          let hit = false
          for (let b = 0; b < box.length; b++) {
            const [l, t, rt, d] = box[b]
            if (x[i] < l - r || x[i] > rt + r || y[i] < t - r || y[i] > d + r) {
              free[i] &= ~(1 << b)
              continue
            }
            if (free[i] & (1 << b)) continue
            const nx = clamp(x[i], l, rt)
            const ny = clamp(y[i], t, d)
            const ex = x[i] - nx
            const ey = y[i] - ny
            const e = Math.hypot(ex, ey)
            if (e >= r) continue
            if (e > 0) {
              x[i] = nx + (ex / e) * r
              y[i] = ny + (ey / e) * r
            } else {
              // right inside: out through the nearest side
              const out = [x[i] - l, rt - x[i], y[i] - t, d - y[i]]
              const m = Math.min(...out)
              if (m === out[2]) y[i] = t - r
              else if (m === out[3]) y[i] = d + r
              else x[i] = m === out[0] ? l - r : rt + r
            }
            hit = true
          }
          if (x[i] < r || x[i] > w - r) x[i] = clamp(x[i], r, w - r)
          if (y[i] > h - r) {
            y[i] = h - r
            hit = true
          }
          if (hit) {
            // friction: it holds on to what it lies on
            ox[i] += (x[i] - ox[i]) * 0.12
            oy[i] += (y[i] - oy[i]) * 0.12
          }
        }
      }
    }

    if (n !== s.n || w !== s.w || reduced) {
      // lay it over the right-hand corner of the first surface, already at rest
      const [, t, r] = box[0] ?? [0, h * 0.3, w * 0.5]
      const at = pointer.inside && reduced
      free.fill(0)
      for (let i = 0; i < n; i++) {
        x[i] = ox[i] = at ? pointer.x : Math.min(w - R, r + gap * (i - n * 0.36))
        y[i] = oy[i] = at ? pointer.y + i * gap : t - R - 1
      }
      s.held = at
      if (!at) for (let k = 0; k < 260; k++) step(1 / 240, false, 0, 0)
      s.calm = 1
    }
    s.n = n
    s.w = w
    s.h = h

    if (!reduced) {
      const held = pointer.inside
      const sx = x[0]
      const sy = y[0]
      const far = held && !s.held
      if (held !== s.held) s.calm = 0
      // picked up from afar: the string flies to the hand
      const pull = far ? 0 : 1
      s.held = held
      const steps = Math.max(1, Math.round(dt / 0.0042))
      const tx = pointer.x
      const ty = pointer.y
      for (let k = 1; k <= steps; k++) {
        const u = pull * (k / steps) || k / steps
        step(dt / steps, held, sx + (tx - sx) * u, sy + (ty - sy) * u)
      }
      let speed = 0
      for (let i = 0; i < n; i++) speed = Math.max(speed, Math.hypot(x[i] - ox[i], y[i] - oy[i]))
      const tip = Math.hypot(x[n - 1] - ox[n - 1], y[n - 1] - oy[n - 1])
      // the tip was flying and has just been yanked straight: crack
      if (s.tip > 8.5 && tip < s.tip * 0.72 && s.crack <= 0) {
        s.crack = 1
        s.cx = x[n - 1]
        s.cy = y[n - 1]
      }
      s.tip = Math.max(tip, s.tip * 0.8)
      s.calm = speed < 0.045 ? s.calm + dt : 0
      s.crack -= dt * 4
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i < n; i++) ctx.lineTo(x[i], y[i])
    ctx.strokeStyle = 'rgba(205,214,232,.85)'
    ctx.lineWidth = Math.max(1.2, size * 0.16)
    ctx.stroke()
    for (let i = 0; i < n - 1; i++) {
      ctx.fillStyle = colors[i % colors.length] || '#fff'
      ctx.beginPath()
      ctx.arc(x[i], y[i], R, 0, TAU)
      ctx.fill()
      // lit from the top left
      const g = ctx.createRadialGradient(x[i] - R * 0.35, y[i] - R * 0.4, 0, x[i], y[i], R * 1.05)
      g.addColorStop(0, 'rgba(255,255,255,.85)')
      g.addColorStop(0.3, 'rgba(255,255,255,.12)')
      g.addColorStop(0.65, 'rgba(0,0,0,0)')
      g.addColorStop(1, 'rgba(0,0,0,.4)')
      ctx.fillStyle = g
      ctx.fill()
    }
    const i = n - 1
    ctx.save()
    ctx.translate(x[i], y[i])
    ctx.rotate(Math.atan2(y[i] - y[i - 1], x[i] - x[i - 1]) - Math.PI / 2)
    ctx.beginPath()
    if (charm === 'heart') {
      ctx.moveTo(0, heavy)
      ctx.bezierCurveTo(-heavy * 1.7, 0, -heavy, -heavy * 1.35, 0, -heavy * 0.55)
      ctx.bezierCurveTo(heavy, -heavy * 1.35, heavy * 1.7, 0, 0, heavy)
    } else if (charm === 'ball') ctx.arc(0, 0, heavy, 0, TAU)
    else
      for (let k = 0; k < 10; k++) {
        const r = heavy * (k % 2 ? 0.62 : 1.15)
        ctx.lineTo(Math.sin((k * TAU) / 10) * r, -Math.cos((k * TAU) / 10) * r)
      }
    ctx.closePath()
    ctx.fillStyle = ctx.strokeStyle = charmColor
    ctx.lineWidth = heavy * 0.35
    ctx.stroke()
    ctx.fill()
    const g = ctx.createRadialGradient(-heavy * 0.35, -heavy * 0.4, 0, 0, 0, heavy * 1.3)
    g.addColorStop(0, 'rgba(255,255,255,.75)')
    g.addColorStop(0.45, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,0,.35)')
    ctx.fillStyle = ctx.strokeStyle = g
    ctx.fill()
    ctx.restore()

    if (s.crack > 0) {
      const c = 1 - s.crack
      ctx.strokeStyle = charmColor
      ctx.lineWidth = 3 * s.crack
      ctx.beginPath()
      for (let k = 0; k < 10; k++) {
        const a = (k * TAU) / 10 + 0.2
        const r = 14 + 34 * (1 - (1 - c) ** 2) * (k % 2 ? 0.7 : 1)
        ctx.moveTo(s.cx + Math.cos(a) * (r - 11 * s.crack), s.cy + Math.sin(a) * (r - 11 * s.crack))
        ctx.lineTo(s.cx + Math.cos(a) * r, s.cy + Math.sin(a) * r)
      }
      ctx.stroke()
    }
    return !reduced && (s.calm < 0.25 || s.crack > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
