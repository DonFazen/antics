import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface InkRibbonTrailProps extends AnticProps {
  /** The page or area to write on. */
  children: ReactNode
  /** Colour of the ribbon's front. */
  color?: string
  /** Colour of the side that shows when the ribbon folds over. */
  backColor?: string
  /** Width of a slow stroke in px. Default 26. */
  width?: number
  /** Seconds a stroke stays before it has dried away. Default 2.6. */
  life?: number
  /** Angle of the pen nib in degrees. It decides which directions come out thin. Default -35. */
  nib?: number
  className?: string
  style?: CSSProperties
}

interface Point {
  x: number
  y: number
  /** 1 for slow and thick, towards 0 for fast and thin. */
  k: number
  age: number
  /** First point of a stroke: do not join it to the one before. */
  cut: boolean
}

const MAX_POINTS = 260
const STEPS = 5 // curve pieces between two points
const SHADES = 14 // steps of light and of shade

const slowness = (speed: number) => clamp(1.12 - speed / 1700, 0.1, 1)
/** B-spline: runs smoothly past the points, so a shaky hand still writes a clean line. */
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  ((1 - t) ** 3 * a + (3 * t * t * t - 6 * t * t + 4) * b + (3 * t * (1 + t - t * t) + 1) * c + t * t * t * d) / 6

/**
 * A broad-nib pen on the end of the pointer. It leaves a satin ink ribbon that
 * is wide when you go slowly, a hairline when you rush, and folds over to its
 * other colour on every loop. Hold the button to press harder.
 */
export function InkRibbonTrail({
  children,
  color = '#5b8cff',
  backColor = '#c06bff',
  width = 26,
  life = 2.6,
  nib = -35,
  className,
  style,
  ...schedule
}: InkRibbonTrailProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ pts: [] as Point[], px: 0, py: 0, k: 0.7, wait: 0, on: false, show: 0, w: 0, h: 0 }).current

  const add = (x: number, y: number, k: number, cut: boolean) => {
    if (s.pts.length >= MAX_POINTS) s.pts.shift()
    s.pts.push({ x, y, k, age: 0, cut })
  }

  /** The opening flourish, `u` from 0 to 1. */
  const flourish = (u: number, w: number, h: number) => {
    const r = Math.min(h * 0.24, w * 0.13) * Math.sin(Math.PI * (0.06 + 0.86 * u)) ** 0.7
    const a = u * TAU * 3.3
    return [w * (0.12 + 0.72 * u) - Math.sin(a) * r, h * 0.52 - Math.cos(a) * r]
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 20 || h < 20) return false // hidden for now: keep everything where it is
    const { pts } = s
    ctx.clearRect(0, 0, w, h)

    // write a flourish first, and leave it there until the pointer arrives
    if (s.show < 2 && pointer.inside) s.show = 2
    if (s.show < 2) {
      // a new size: write it again, up to where it had got
      const fresh = w !== s.w || h !== s.h
      if (fresh) pts.length = 0
      const to = reduced ? 1 : Math.min(1, s.show + dt / 1.5)
      const n = 110
      for (let i = fresh ? 0 : Math.ceil(s.show * n); i < to * n; i++) {
        const [x, y] = flourish(i / n, w, h)
        const [x2, y2] = flourish((i + 1) / n, w, h)
        add(x, y, slowness(Math.hypot(x2 - x, y2 - y) * 62) * Math.min(1, i / 9), i === 0)
      }
      s.show = to
    } else {
      for (const p of pts) p.age += dt
      while (pts.length && pts[0].age > life) pts.shift()
      s.wait += dt
      const dx = pointer.x - s.px
      const dy = pointer.y - s.py
      const d = Math.hypot(dx, dy)
      if (!pointer.inside) s.on = false
      else if (!s.on || d > 5) {
        const k = slowness(d / Math.max(s.wait, 0.008)) * (pointer.down ? 1.7 : 1)
        s.k = s.on ? lerp(s.k, k, 0.22) : 0.1
        add(pointer.x, pointer.y, s.k, !s.on)
        s.on = true
        s.wait = 0
        s.px = pointer.x
        s.py = pointer.y
      }
    }
    s.w = w
    s.h = h

    const nx = Math.cos((nib * Math.PI) / 180) / 2
    const ny = Math.sin((nib * Math.PI) / 180) / 2
    ctx.lineCap = 'round'
    const n = pts.length
    let was = ''
    for (let i = 0; i < n - 1; i++) {
      const b = pts[i]
      const c = pts[i + 1]
      if (c.cut) continue
      const a = b.cut || !i ? b : pts[i - 1]
      const d = i + 2 < n && !pts[i + 2].cut ? pts[i + 2] : c
      let x = curve(a.x, b.x, c.x, d.x, 0)
      let y = curve(a.y, b.y, c.y, d.y, 0)
      for (let j = 1; j <= STEPS; j++) {
        const t = j / STEPS
        const X = curve(a.x, b.x, c.x, d.x, t)
        const Y = curve(a.y, b.y, c.y, d.y, t)
        const wet = 1 - clamp(lerp(b.age, c.age, t) / life, 0, 1)
        // thins to nothing as it dries, and to a point at the pen
        const size = width * lerp(b.k, c.k, t) * Math.min(1, wet * 1.9) * Math.min(1, (n - i - t) / 9)
        const ox = nx * size
        const oy = ny * size
        const len = Math.hypot(X - x, Y - y) || 1
        const side = ((X - x) * ny - (Y - y) * nx) / len // which way up, and how broad
        const light = Math.round(((X - x) * 0.55 - (Y - y) * 0.84) * (SHADES / len))
        const style = `color-mix(in srgb,${side > 0 ? color : backColor},${light > 0 ? '#fff' : '#000'} ${Math.abs(light) * (light > 0 ? 3 : 3.4)}%)`
        if (style !== was) ctx.fillStyle = ctx.strokeStyle = was = style
        ctx.beginPath()
        ctx.moveTo(x - ox, y - oy)
        ctx.lineTo(x + ox, y + oy)
        ctx.lineTo(X + ox, Y + oy)
        ctx.lineTo(X - ox, Y - oy)
        ctx.closePath()
        ctx.lineWidth = Math.min(size, 0.8 + size * 0.09)
        ctx.fill()
        ctx.stroke()
        x = X
        y = Y
      }
    }
    return s.show < 1 || (s.show > 1 && n > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
