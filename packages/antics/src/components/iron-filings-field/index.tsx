import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface IronFilingsFieldProps extends AnticProps {
  /** The area whose background is strewn with filings. */
  children: ReactNode
  /** CSS selector for the elements (inside the area) that act as fixed magnets. */
  poles?: string
  /** Filing colour. */
  color?: string
  /** Distance between filings in px. Grows on large areas to stay under the cap. Default 22. */
  spacing?: number
  /** Scale of the filings' length. Default 1. */
  length?: number
  className?: string
  style?: CSSProperties
}

const MAX_FILINGS = 900
const MAX_POLES = 12
const POLES = '[data-pole], button, a, input'
const SOFT = 300 // px², keeps the field finite right at a pole

/**
 * A background of iron filings. Each one turns to lie along the magnetic field
 * between the cursor and the real buttons, which act as fixed magnets, so
 * sweeping the pointer combs flowing lines through the page. Hold the button
 * down and the cursor's field curls into rings, like the field round a wire.
 */
export function IronFilingsField({
  children,
  poles = POLES,
  color = '#9fb0d0',
  spacing = 22,
  length = 1,
  className,
  style,
  ...schedule
}: IronFilingsFieldProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    /** Angle and field strength (0 to 1) of each filing. */
    a: new Float32Array(MAX_FILINGS),
    m: new Float32Array(MAX_FILINGS),
    /** Magnet boxes as [left, top, right, bottom], in canvas pixels. */
    box: new Float32Array(MAX_POLES * 4),
    count: 0,
    scanned: 0,
    w: 0,
    h: 0,
    step: 22,
    cols: 1,
    n: 0,
    on: 0,
    twist: 0,
  }).current

  const scan = (canvas: HTMLCanvasElement) => {
    s.count = 0
    const host = hostRef.current
    if (!host) return
    let found: NodeListOf<Element>
    try {
      found = host.querySelectorAll(poles)
    } catch {
      return // not a valid selector: the cursor is the only magnet
    }
    const c = canvas.getBoundingClientRect()
    for (let i = 0; i < found.length && s.count < MAX_POLES; i++) {
      const r = found[i].getBoundingClientRect()
      if (!r.width || !r.height) continue
      const k = s.count++ * 4
      s.box[k] = r.left - c.left
      s.box[k + 1] = r.top - c.top
      s.box[k + 2] = r.right - c.left
      s.box[k + 3] = r.bottom - c.top
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const { a, m, box } = s
    const now = performance.now()
    const resized = w !== s.w || h !== s.h
    if (resized) {
      s.w = w
      s.h = h
      s.step = Math.max(spacing, 8, Math.sqrt((w * h) / MAX_FILINGS) * 1.06)
      s.cols = Math.ceil(w / s.step) || 1
      s.n = Math.min(s.cols * Math.ceil(h / s.step), MAX_FILINGS)
    }
    if (resized || (pointer.inside && now - s.scanned > 500)) {
      scan(canvas)
      s.scanned = now
    }
    // after a resize, and under reduced motion, filings take their place at once
    const snap = resized || reduced
    const live = pointer.inside && !reduced
    const ease = Math.min(1, dt * 8)
    const wantTwist = live && pointer.down ? 1 : 0
    s.on += ((live ? 1 : 0) - s.on) * (snap ? 1 : ease)
    s.twist += (wantTwist - s.twist) * (snap ? 1 : ease)
    let busy = Math.abs(wantTwist - s.twist) > 0.01 || Math.abs((live ? 1 : 0) - s.on) > 0.01
    const ct = Math.cos((s.twist * Math.PI) / 2) * s.on
    const st = Math.sin((s.twist * Math.PI) / 2) * s.on
    const { step, cols } = s

    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    ctx.lineWidth = 1.5
    for (let i = 0; i < s.n; i++) {
      // two cheap fixed random numbers per filing: its jitter, laziness and resting angle
      const f = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
      const g = (f * 57.31) % 1
      const row = (i / cols) | 0
      const x = ((i % cols) + 0.5 + (row & 1 ? 0.25 : -0.25) + (f - 0.5) * 0.45) * step
      const y = (row + 0.5 + (g - 0.5) * 0.45) * step
      // with no magnet near, a filing just lies where it fell
      let bx = Math.cos(g * TAU) * 0.006
      let by = Math.sin(g * TAU) * 0.006
      let covered = false
      for (let k = 0; k < s.count * 4; k += 4) {
        // the nearest point of the magnet's box, so lines leave its edges squarely
        const dx = x - clamp(x, box[k], box[k + 2])
        const dy = y - clamp(y, box[k + 1], box[k + 3])
        const q = dx * dx + dy * dy
        if (!q) covered = true
        bx += (dx * 0.7) / (q + SOFT)
        by += (dy * 0.7) / (q + SOFT)
      }
      const dx = x - pointer.x
      const dy = y - pointer.y
      const inv = 1 / (dx * dx + dy * dy + SOFT)
      // opposite pole to the buttons, so lines run from one to the other; twisted a quarter turn while pressed
      bx -= (dx * ct - dy * st) * inv
      by -= (dy * ct + dx * st) * inv

      // a filing has no head or tail: turn the short way round
      let da = Math.atan2(by, bx) - a[i]
      da -= Math.PI * Math.round(da / Math.PI)
      const dm = clamp(Math.hypot(bx, by) * 45, 0, 1) - m[i]
      if (snap) {
        a[i] += da
        m[i] += dm
      } else {
        if (Math.abs(da) > 0.02 || Math.abs(dm) > 0.02) busy = true
        a[i] += da * Math.min(1, dt * (5 + f * 9))
        m[i] += dm * ease
      }
      if (covered) continue
      const len = (2.5 + 5.5 * m[i]) * Math.min(1.6, step / 22) * length
      const ux = Math.cos(a[i]) * len
      const uy = Math.sin(a[i]) * len
      ctx.globalAlpha = 0.2 + 0.7 * m[i]
      ctx.beginPath()
      ctx.moveTo(x - ux, y - uy)
      ctx.lineTo(x + ux, y + uy)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    return busy && !reduced
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    // z-index 0 makes the wrapper its own layer, so the canvas sits above its background and below its content
    <AnticHost canvasRef={ref} hostRef={hostRef} behind className={className} style={{ zIndex: 0, ...style }}>
      {children}
    </AnticHost>
  )
}
