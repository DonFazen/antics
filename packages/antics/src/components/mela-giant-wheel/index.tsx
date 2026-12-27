import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, useReducedMotion, type AnticProps, type Frame } from '../../core'

export interface MelaGiantWheelProps extends AnticProps {
  /** The page area, card or footer the wheel stands in. */
  children?: ReactNode
  /** Diameter of the wheel in px. Default 230. */
  size?: number
  /** Number of gondolas. Default 10. */
  gondolas?: number
  /** Gondola colours, used in turn. */
  colors?: string[]
  /** Colours of the light bulbs. */
  bulbColors?: string[]
  /** Colour of the steel. Default `"#c9d2e3"`. */
  frameColor?: string
  /** How strongly scrolling turns the wheel. 0 switches it off. Default 1. */
  scrollSpin?: number
  /** Which bottom corner it stands in. Default `"right"`. */
  corner?: 'left' | 'right'
  className?: string
  style?: CSSProperties
}

const PAINT = ['#ff4f79', '#ffc933', '#2fc7b5', '#7b6dff', '#ff8a3c']
const BULBS = ['#fff1b8', '#ff7ab8', '#7fe3ff']
const SKIN = ['#8d5a3b', '#c68a5e', '#e2b48c']
const B = 26

/**
 * A fairground giant wheel stands in the corner and turns as you scroll. Drag
 * it round or flick it: the gondolas swing outward as it speeds up, the lights
 * streak and chase, and the passengers throw their arms in the air.
 */
export function MelaGiantWheel({
  children,
  size = 230,
  gondolas = 10,
  colors = PAINT,
  bulbColors = BULBS,
  frameColor = '#c9d2e3',
  scrollSpin = 1,
  corner = 'right',
  className,
  style,
  ...schedule
}: MelaGiantWheelProps) {
  const enabled = useEnabled(schedule)
  const still = useReducedMotion()
  const s = useRef({
    a: 0.2,
    spin: 1.1, // turning slowly to a stop when you first see it
    held: false,
    last: 0,
    trace: 0,
    lean: new Float64Array(24),
    dlean: new Float64Array(24),
    glow: 0,
    moved: false,
  }).current
  const n = clamp(Math.round(gondolas), 3, 24)

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden or not laid out yet
    const R = size * 0.5 - size * 0.06
    const cx = corner === 'left' ? B + size * 0.56 : w - B - size * 0.56
    const cy = h - B - size * 0.62
    const ground = h - B
    const car = size * 0.115 // gondola width
    const rod = car * 0.62 // pivot to the weight of the gondola
    const paint = colors.length ? colors : PAINT
    const bulbs = bulbColors.length ? bulbColors : BULBS
    const before = s.spin

    if (s.held) {
      const now = Math.atan2(pointer.y - cy, pointer.x - cx)
      let d = now - s.last
      d -= Math.round(d / TAU) * TAU
      s.last = now
      s.a += d
      if (Math.abs(d) > 0.02) s.moved = true
      if (dt) s.spin += (d / dt - s.spin) * Math.min(1, dt * 16)
      if (!pointer.down) s.held = false
    } else {
      s.spin = clamp(s.spin, -13, 13) * Math.exp(-dt * (Math.abs(s.spin) < 0.6 ? 1.1 : 0.42))
      s.a += s.spin * dt
    }
    if (reduced) s.spin = 0
    const speed = Math.abs(s.spin)
    s.glow += (clamp((speed - 1) / 6, 0, 1) - s.glow) * Math.min(1, dt * 5)
    const bend = dt ? clamp((s.spin - before) / dt, -30, 30) : 0

    /* each gondola is a pendulum hanging from a moving pin */
    let busy = 0
    for (let i = 0; i < n; i++) {
      if (reduced) {
        s.lean[i] = s.dlean[i] = 0
        continue
      }
      const p = s.a + (i / n) * TAU
      const c = Math.cos(p)
      const k = Math.sin(p)
      // acceleration of the pin: towards the hub, plus speeding up along the rim
      const sx = -s.spin * s.spin * R * c - bend * R * k
      const sy = -s.spin * s.spin * R * k + bend * R * c
      const steps = 3
      const q = dt / steps
      for (let j = 0; j < steps; j++) {
        const o = s.lean[i]
        // lean is measured from straight down
        const acc = (-(900 - sy) * Math.sin(o) - sx * Math.cos(o)) / (rod * 2.2) - s.dlean[i] * 2.4
        s.dlean[i] = clamp(s.dlean[i] + acc * q, -16, 16)
        s.lean[i] = o + s.dlean[i] * q
      }
      s.lean[i] -= Math.round(s.lean[i] / TAU) * TAU
      busy = Math.max(busy, Math.abs(s.lean[i]) * 2, Math.abs(s.dlean[i]))
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const bar = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
    }

    /* back legs */
    ctx.strokeStyle = frameColor
    ctx.globalAlpha = 0.45
    ctx.lineWidth = size * 0.02
    ctx.beginPath()
    bar(cx, cy, cx - size * 0.2, ground)
    bar(cx, cy, cx + size * 0.2, ground)
    ctx.stroke()
    ctx.globalAlpha = 1

    /* rims, spokes and cross bracing */
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(s.a)
    ctx.strokeStyle = frameColor
    ctx.lineWidth = size * 0.013
    ctx.beginPath()
    ctx.arc(0, 0, R, 0, TAU)
    ctx.moveTo(R * 0.86, 0)
    ctx.arc(0, 0, R * 0.86, 0, TAU)
    ctx.moveTo(R * 0.4, 0)
    ctx.arc(0, 0, R * 0.4, 0, TAU)
    ctx.stroke()
    ctx.lineWidth = size * 0.007
    ctx.beginPath()
    const at = (k: number, r: number): [number, number] => [Math.cos((k / n) * TAU) * r, Math.sin((k / n) * TAU) * r]
    for (let i = 0; i < n; i++) {
      bar(0, 0, ...at(i, R))
      bar(...at(i, R * 0.4), ...at(i + 0.5, R * 0.86))
      bar(...at(i + 1, R * 0.4), ...at(i + 0.5, R * 0.86))
      for (let k = 0; k < 3; k++) bar(...at(i + k / 3, k % 2 ? R : R * 0.86), ...at(i + (k + 1) / 3, k % 2 ? R * 0.86 : R))
    }
    ctx.stroke()
    ctx.restore()

    /* bulbs: dots at rest, streaks of light at speed */
    ctx.globalCompositeOperation = 'lighter'
    const bulb = (a: number, r: number, k: number) => {
      const c = bulbs[(((k + (((s.a / TAU) * n) | 0)) % bulbs.length) + bulbs.length) % bulbs.length]
      const x = cx + Math.cos(a) * r
      const y = cy + Math.sin(a) * r
      ctx.strokeStyle = ctx.fillStyle = c
      if (s.glow > 0.02) {
        ctx.globalAlpha = 0.5 * s.glow
        ctx.lineWidth = size * 0.014
        ctx.beginPath()
        ctx.arc(cx, cy, r, s.spin > 0 ? a - s.spin * 0.07 : a, s.spin > 0 ? a : a - s.spin * 0.07)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.22
      ctx.beginPath()
      ctx.arc(x, y, size * (0.022 + s.glow * 0.012), 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(x, y, size * 0.0095, 0, TAU)
      ctx.fill()
    }
    for (let i = 0; i < n * 3; i++) {
      const a = s.a + ((i + 0.5) / n / 3) * TAU
      bulb(a, R, i)
      if (i % 3 === 1) for (let k = 1; k < 5; k++) bulb(s.a + ((i - 1) / n / 3) * TAU, R * k * 0.19, i + k)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'

    /* front legs, hub and base */
    ctx.strokeStyle = frameColor
    ctx.lineWidth = size * 0.03
    ctx.beginPath()
    bar(cx, cy, cx - size * 0.27, ground - 3)
    bar(cx, cy, cx + size * 0.27, ground - 3)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(0,0,0,.22)'
    ctx.lineWidth = size * 0.01
    ctx.beginPath()
    bar(cx + 2, cy + 4, cx + size * 0.27 + 2, ground - 3)
    bar(cx + 2, cy + 4, cx - size * 0.27 + 2, ground - 3)
    ctx.stroke()
    ctx.fillStyle = paint[0]
    ctx.beginPath()
    ctx.roundRect(cx - size * 0.33, ground - size * 0.035, size * 0.66, size * 0.035, 3)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.3)'
    ctx.fillRect(cx - size * 0.32, ground - size * 0.033, size * 0.64, 1.5)
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i ? paint[1 % paint.length] : paint[0]
      ctx.beginPath()
      for (let k = 0; k <= 40; k++) {
        const q = size * (i ? 0.035 : 0.062 + 0.008 * Math.cos((k / 40) * TAU * 10))
        ctx.lineTo(cx + Math.cos((k / 40) * TAU + s.a) * q, cy + Math.sin((k / 40) * TAU + s.a) * q)
      }
      ctx.fill()
    }

    /* gondolas */
    for (let i = 0; i < n; i++) {
      const p = s.a + (i / n) * TAU
      ctx.save()
      ctx.translate(cx + Math.cos(p) * R, cy + Math.sin(p) * R)
      ctx.rotate(-s.lean[i])
      const c = paint[i % paint.length]
      const u = car / 2
      ctx.strokeStyle = frameColor
      ctx.lineWidth = Math.max(1, car * 0.06)
      ctx.beginPath()
      bar(-u * 0.75, u * 0.25, -u * 0.75, u * 1.2)
      bar(u * 0.75, u * 0.25, u * 0.75, u * 1.2)
      ctx.stroke()
      // two passengers; their arms go up as it speeds up
      const up = clamp((speed - 2.2) / 2.5, 0, 1)
      for (const f of [-1, 1]) {
        const x = f * u * 0.4
        ctx.strokeStyle = ctx.fillStyle = SKIN[(i + f + 1) % 3]
        ctx.lineWidth = car * 0.075
        ctx.beginPath()
        ctx.moveTo(x + f * u * 0.12, u * 1.15)
        ctx.lineTo(x + f * u * 0.3, u * (1.15 - up * 0.75))
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, u * 0.78, u * 0.29, 0, TAU)
        ctx.fill()
        ctx.fillStyle = '#1d1716'
        ctx.beginPath()
        ctx.arc(x, u * 0.74, u * 0.3, Math.PI * 1.08, -0.08 * Math.PI)
        ctx.fill()
      }
      // scalloped canopy
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.moveTo(-u * 1.05, u * 0.32)
      ctx.quadraticCurveTo(-u * 0.3, u * 0.1, 0, -u * 0.38)
      ctx.quadraticCurveTo(u * 0.3, u * 0.1, u * 1.05, u * 0.32)
      for (let k = 0; k < 4; k++) ctx.arc(u * (0.79 - k * 0.525), u * 0.32, u * 0.262, 0, Math.PI)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      ctx.beginPath()
      ctx.moveTo(0, -u * 0.38)
      ctx.quadraticCurveTo(u * 0.05, u * 0.1, u * 0.52, u * 0.32)
      ctx.lineTo(0, u * 0.32)
      ctx.fill()
      // tub
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.moveTo(-u, u * 1.1)
      ctx.lineTo(u, u * 1.1)
      ctx.quadraticCurveTo(u * 0.95, u * 1.95, 0, u * 1.95)
      ctx.quadraticCurveTo(-u * 0.95, u * 1.95, -u, u * 1.1)
      ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,.2)'
      ctx.beginPath()
      ctx.moveTo(-u * 0.93, u * 1.42)
      ctx.lineTo(u * 0.93, u * 1.42)
      ctx.quadraticCurveTo(u * 0.8, u * 1.95, 0, u * 1.95)
      ctx.quadraticCurveTo(-u * 0.8, u * 1.95, -u * 0.93, u * 1.42)
      ctx.fill()
      ctx.fillStyle = '#fff3cf'
      ctx.fillRect(-u, u * 1.08, u * 2, u * 0.13)
      ctx.restore()
    }
    return !reduced && (s.held || speed > 0.012 || busy > 0.02 || s.glow > 0.01)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled || !scrollSpin) return
    let last = scrollY
    const scroll = () => {
      s.spin = clamp(s.spin + (scrollY - last) * 0.012 * scrollSpin, -7, 7)
      last = scrollY
      wake()
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [enabled, scrollSpin])

  return (
    <AnticHost canvasRef={ref} bleed={B} className={className} style={{ minHeight: size * 1.16, minWidth: Math.min(size * 1.12, 300), ...style }}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Spin the giant wheel"
          onPointerDown={(e) => {
            if (e.button) return
            const r = e.currentTarget.getBoundingClientRect()
            s.held = true
            s.moved = false
            s.last = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2)
          }}
          onClick={(e) => {
            // a tap or a key press gives it a push; the end of a drag does not
            if ((e.detail && s.moved) || still) return
            s.spin += s.spin < 0 ? -4 : 4
            wake()
          }}
          style={{
            position: 'absolute',
            bottom: size * 0.06,
            [corner]: 0,
            width: size * 1.12,
            height: size * 1.12,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}
