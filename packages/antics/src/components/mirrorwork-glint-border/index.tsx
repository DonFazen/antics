import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface MirrorworkGlintBorderProps extends AnticProps {
  /** The element that gets the embroidered border. */
  children: ReactNode
  /** Distance between mirrors in px. Default 30. */
  spacing?: number
  /** Corner radius of the wrapped element in px. Default 12. */
  radius?: number
  /** Thread colours, used in turn. */
  colors?: string[]
  /** Colour of the mirror glass. Default a cool silver. */
  mirrorColor?: string
  /** Start with every nth mirror flipped to its thread side. Default 0 (none). */
  pattern?: number
  /** Called with the number of flipped mirrors after each click. */
  onFlip?: (flipped: number) => void
  className?: string
  style?: CSSProperties
}

const B = 20 // canvas reach outside the element
const OFF = 9 // the band of mirrors runs this far outside the edge
const R = 5 // mirror radius
const MAX = 40 // mirrors
const COLORS = ['#ff3d81', '#ffb300', '#19c3b1', '#8a5cf6', '#ff6a3d']
const STITCH = [2, 1.4]
const RUN = [5, 4]
const SOLID: number[] = []

/**
 * An embroidered border of tiny abhla mirrors around whatever you wrap. Each
 * mirror glints when the cursor stands at its angle; click one to flip it to
 * its thread side and leave a pattern.
 */
export function MirrorworkGlintBorder({
  children,
  spacing = 30,
  radius = 12,
  colors = COLORS,
  mirrorColor = '#aebccb',
  pattern = 0,
  onFlip,
  className,
  style,
  ...schedule
}: MirrorworkGlintBorderProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    n: 0,
    w: 0,
    h: 0,
    sp: 0,
    r: 0,
    // even slots are mirrors, odd slots the little diamonds between them
    x: new Float32Array(MAX * 2),
    y: new Float32Array(MAX * 2),
    f: new Float32Array(MAX),
    on: new Uint8Array(MAX),
    seeded: false,
  }).current
  const flipped = useRef(onFlip)
  flipped.current = onFlip

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const bx = B - OFF
    const bw = w - bx * 2
    const bh = h - bx * 2
    if (bw <= 4 || bh <= 4) return false
    const r = Math.min(radius + OFF, bw / 2, bh / 2)

    if (w !== s.w || h !== s.h || spacing !== s.sp || r !== s.r) {
      s.w = w
      s.h = h
      s.sp = spacing
      s.r = r
      // walk the rounded rectangle clockwise from the middle of the top side
      const lx = bw - r * 2
      const ly = bh - r * 2
      const q = (r * TAU) / 4
      const total = (lx + ly) * 2 + q * 4
      const n = clamp(Math.round(total / Math.max(12, spacing)), 4, MAX)
      s.n = n
      for (let i = 0; i < n * 2; i++) {
        let d = (lx / 2 + (i * total) / (n * 2)) % total
        let px = bx + r
        let py = bx
        for (let k = 0; k < 8; k++) {
          const a = (k * TAU) / 4
          const cx = Math.cos(a)
          const sy = Math.sin(a)
          const side = k % 2 ? ly : lx
          if (d <= side) {
            px += cx * d
            py += sy * d
            break
          }
          px += cx * side
          py += sy * side
          const ox = px - sy * r
          const oy = py + cx * r
          if (d - side <= q) {
            const b = a - TAU / 4 + (d - side) / r
            px = ox + Math.cos(b) * r
            py = oy + Math.sin(b) * r
            break
          }
          d -= side + q
          px = ox + cx * r
          py = oy + sy * r
        }
        s.x[i] = px
        s.y[i] = py
      }
      if (!s.seeded) {
        s.seeded = true
        if (pattern > 0) for (let i = 0; i < n; i += Math.max(1, Math.round(pattern))) s.on[i] = s.f[i] = 1
      }
    }

    ctx.clearRect(0, 0, w, h)
    const len = colors.length

    /* two rows of running stitch, one each side of the mirrors */
    ctx.lineWidth = 1.5
    ctx.strokeStyle = colors[1 % len]
    ctx.globalAlpha = 0.7
    ctx.setLineDash(RUN)
    ctx.beginPath()
    ctx.roundRect(bx - 4.5, bx - 4.5, bw + 9, bh + 9, r + 4.5)
    ctx.roundRect(bx + 4.5, bx + 4.5, bw - 9, bh - 9, Math.max(0, r - 4.5))
    ctx.stroke()
    ctx.globalAlpha = 1

    // the cursor is the lamp; with no cursor (or reduced motion) it sits far up and to the left
    const far = reduced || pointer.x < -1e3
    const lx = far ? -1e4 : pointer.x
    const ly = far ? -1e4 : pointer.y
    let busy = false

    for (let i = 0; i < s.n; i++) {
      const x = s.x[i * 2]
      const y = s.y[i * 2]
      const mx = s.x[i * 2 + 1]
      const my = s.y[i * 2 + 1]
      ctx.fillStyle = colors[(i + 2) % len]
      ctx.beginPath()
      ctx.moveTo(mx, my - 3)
      ctx.lineTo(mx + 3, my)
      ctx.lineTo(mx, my + 3)
      ctx.lineTo(mx - 3, my)
      ctx.fill()

      let f = s.f[i]
      const to = s.on[i]
      if (f !== to) {
        f = reduced ? to : to > f ? Math.min(1, f + dt * 4) : Math.max(0, f - dt * 4)
        s.f[i] = f
        if (f !== to) busy = true
      }
      const back = f > 0.5
      const col = colors[i % len]

      // every mirror is tilted its own way, so each catches the light at a different angle
      const dx = lx - x
      const dy = ly - y
      const th = Math.atan2(dy, dx)
      const c = Math.cos(th - i * 2.4)
      const c2 = c > 0 ? c * c : 0
      const near = clamp(1 - Math.hypot(dx, dy) / 200, 0, 1)
      const g = Math.min(1, c2 * c2 * c2 * c2 * (0.65 + 0.35 * near) + near * near * 0.35)

      ctx.save()
      ctx.translate(x, y)
      // buttonhole stitches holding the mirror down
      ctx.strokeStyle = col
      ctx.lineWidth = 3
      ctx.setLineDash(STITCH)
      ctx.beginPath()
      ctx.arc(0, 0, R + 2.2, 0, TAU)
      ctx.stroke()
      ctx.setLineDash(SOLID)
      ctx.scale(Math.max(0.06, Math.abs(Math.cos(f * Math.PI))), 1)
      ctx.fillStyle = back ? col : mirrorColor
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, TAU)
      ctx.fill()
      ctx.fillStyle = ctx.strokeStyle = '#fff'
      if (back) {
        ctx.globalAlpha = 0.8
        ctx.lineWidth = 1.1
        ctx.beginPath()
        ctx.moveTo(-2, -2)
        ctx.lineTo(2, 2)
        ctx.moveTo(2, -2)
        ctx.lineTo(-2, 2)
        ctx.stroke()
      } else {
        ctx.globalAlpha = g * 0.8
        ctx.fill()
        ctx.globalAlpha = 0.3 + g * 0.7
        ctx.beginPath()
        ctx.arc(Math.cos(th) * 2, Math.sin(th) * 2, 1.5, 0, TAU)
        ctx.fill()
      }
      ctx.restore()

      if (!back && g > 0.55) {
        const k = (g - 0.55) / 0.45
        const ray = 3 + k * 6
        ctx.globalAlpha = k
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x - ray, y)
        ctx.lineTo(x + ray, y)
        ctx.moveTo(x, y - ray)
        ctx.lineTo(x, y + ray)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    }
    return busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // A click on a mirror flips it. The click still reaches whatever is underneath.
  useEffect(() => {
    if (!enabled) return
    const press = (e: PointerEvent) => {
      const c = ref.current
      if (!c) return
      const r = c.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      for (let i = 0; i < s.n; i++) {
        if (Math.hypot(x - s.x[i * 2], y - s.y[i * 2]) < 11) {
          s.on[i] ^= 1
          let count = 0
          for (let j = 0; j < s.n; j++) count += s.on[j]
          flipped.current?.(count)
          wake()
          break
        }
      }
    }
    window.addEventListener('pointerdown', press)
    return () => window.removeEventListener('pointerdown', press)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={B} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
