import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpinnerPendulumRowProps extends AnticProps {
  /** The wait is over: the cradle is replaced by `children` in the same render. */
  done?: boolean
  /** What to show once `done` is true. */
  children?: ReactNode
  /** Overall width in px. Default 120. */
  size?: number
  /** Number of hanging balls, 3 to 7. Default 5. */
  balls?: number
  /** Ball colour. Default a soft blue that reads on dark and light pages. */
  color?: string
  /** Colour of the beam and the strings. */
  frameColor?: string
  /** Swing tempo multiplier. Default 1. */
  speed?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const IDLE = 0.55 // rad the end ball swings out to when left alone
const MAX_ANGLE = 1.25 // how far a ball can be pulled
const STEPS = 4 // physics sub-steps per frame
const PAD_Y = 4

/**
 * A row of hanging balls that clacks back and forth as a loading indicator.
 * Pull any ball back and let go to set your own amplitude: pull two and two
 * fly out the other side. The moment `done` is true it is gone.
 */
export function SpinnerPendulumRow({
  done = false,
  children,
  size = 120,
  balls = 5,
  color = '#6ea8fe',
  frameColor = 'rgba(128,140,165,.55)',
  speed = 1,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SpinnerPendulumRowProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLSpanElement | null>(null)
  const n = clamp(Math.round(balls), 3, 7)
  const r = size / (2 * n + 5.4) // room for one ball to swing out on each side
  const len = r * 5.2
  const padX = Math.ceil(r * 2.6)
  const height = Math.ceil(len + r + 8)
  const k = 27 * speed * speed // gravity over string length
  const pivotX = (i: number) => padX + r * 3.7 + i * r * 2
  const pivotY = PAD_Y + 3
  const energyAt = (angle: number) => k * (1 - Math.cos(angle))

  const s = useRef({
    /** Angle from straight down, per ball. */
    a: [] as number[],
    /** Angular velocity, per ball. */
    w: [] as number[],
    /** Clack flash per gap between neighbours, 1 fading to 0. */
    f: [] as number[],
    held: -1,
    heldW: 0,
    /** The swing energy the cradle keeps itself at. */
    e0: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const { a, w: v, f } = s
    if (a.length !== n) {
      a.length = v.length = f.length = n
      a.fill(0)
      v.fill(0)
      f.fill(0)
      a[0] = -IDLE
      s.e0 = 0
      s.held = -1
    }
    if (!s.e0) s.e0 = energyAt(IDLE)
    const held = s.held

    if (held >= 0) {
      if (!pointer.down) {
        s.held = -1
        if (host.current) host.current.style.cursor = 'grab'
        let e = 0
        for (let i = 0; i < n; i++) e += 0.5 * v[i] * v[i] + energyAt(a[i])
        s.e0 = clamp(e, energyAt(0.3), energyAt(1.2) * 2)
      } else {
        const to = clamp(Math.atan2(pointer.x - pivotX(held), Math.max(pointer.y - pivotY, 1)), -MAX_ANGLE, MAX_ANGLE)
        if (dt > 0) s.heldW = lerp(s.heldW, clamp((to - a[held]) / dt, -14, 14), 0.4)
        a[held] = to
        v[held] = s.heldW
      }
    }

    if (reduced) {
      // A still pose; it only moves while a ball is being dragged.
      for (let i = 0; i < n; i++) {
        if (i !== s.held) a[i] = s.held < 0 && !i ? -IDLE : 0
        v[i] = f[i] = 0
      }
      for (let i = s.held + 1; s.held >= 0 && i < n; i++) a[i] = Math.max(a[i], a[i - 1])
      for (let i = s.held - 1; i >= 0; i--) a[i] = Math.min(a[i], a[i + 1])
    } else {
      const step = dt / STEPS
      for (let q = 0; q < STEPS; q++) {
        for (let i = 0; i < n; i++) {
          if (i === s.held) continue
          v[i] -= k * Math.sin(a[i]) * step
          a[i] += v[i] * step
          if (Math.abs(a[i]) > 1.4) {
            a[i] = clamp(a[i], -1.4, 1.4)
            v[i] = 0
          }
          // a ball that is all but hanging still hangs still
          if (Math.abs(a[i]) < 0.012 && Math.abs(v[i]) < 0.12) a[i] = v[i] = 0
        }
        // Equal balls trade speeds when they meet; repeated passes carry the knock down the row.
        for (let pass = 1; pass < n; pass++) {
          for (let i = 0; i < n - 1; i++) {
            const j = i + 1
            const closing = v[i] - v[j]
            if (i === s.held || j === s.held || closing <= 0 || a[i] < a[j] - 1e-3) continue
            const mover = Math.abs(v[i]) > Math.abs(v[j]) ? i : j
            a[mover] = a[i + j - mover]
            const t = v[i]
            v[i] = v[j]
            v[j] = t
            if (closing > 1) f[i] = 1
          }
        }
        // The held ball cannot be pushed: neighbours pile up against it and bounce a little.
        for (let i = s.held + 1; s.held >= 0 && i < n; i++) {
          if (a[i] >= a[i - 1]) break
          a[i] = a[i - 1]
          if (v[i] < v[i - 1]) v[i] = v[i - 1] + 0.5 * (v[i - 1] - v[i])
        }
        for (let i = s.held - 1; i >= 0; i--) {
          if (a[i] <= a[i + 1]) break
          a[i] = a[i + 1]
          if (v[i] > v[i + 1]) v[i] = v[i + 1] + 0.5 * (v[i + 1] - v[i])
        }
      }
      if (s.held < 0) {
        // Keep the swing alive at the energy the last release gave it.
        let e = 0
        for (let i = 0; i < n; i++) e += 0.5 * v[i] * v[i] + energyAt(a[i])
        if (e < s.e0 * 0.02) v[0] = -Math.sqrt(2 * s.e0)
        else {
          const gain = 1 + clamp((s.e0 - e) / s.e0, -1, 1) * dt * 1.2
          for (let i = 0; i < n; i++) v[i] *= gain
        }
      }
      for (let i = 0; i < n; i++) f[i] = Math.max(0, f[i] - dt * 5)
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    ctx.strokeStyle = frameColor
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      ctx.moveTo(pivotX(i), pivotY)
      ctx.lineTo(pivotX(i) + Math.sin(a[i]) * len, pivotY + Math.cos(a[i]) * len)
    }
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(pivotX(0) - r, pivotY)
    ctx.lineTo(pivotX(n - 1) + r, pivotY)
    ctx.stroke()

    for (let i = 0; i < n; i++) {
      const x = pivotX(i) + Math.sin(a[i]) * len
      const y = pivotY + Math.cos(a[i]) * len
      const grow = i === s.held ? 0.6 : -0.4
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, r + grow, 0, TAU)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.34)'
      ctx.beginPath()
      ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.3, 0, TAU)
      ctx.fill()
    }
    // a small flash where two balls clack
    for (let i = 0; i < n - 1; i++) {
      if (f[i] <= 0) continue
      const mid = (a[i] + a[i + 1]) / 2
      ctx.strokeStyle = `rgba(255,255,255,${f[i] * 0.9})`
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(pivotX(i) + r + Math.sin(mid) * len, pivotY + Math.cos(mid) * len, r * (0.35 + (1 - f[i]) * 0.7), 0, TAU)
      ctx.stroke()
    }
    return !reduced || s.held >= 0
  }

  // The loop runs whenever we are waiting; `enabled` only switches the toy on.
  const { ref, wake } = useAnticCanvas(draw, !done)

  if (done) return <>{children}</>

  const onPointerDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!enabled || e.button || s.a.length !== n) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - box.left + padX
    const y = e.clientY - box.top + PAD_Y
    let best = -1
    let near = r * r * 6
    for (let i = 0; i < n; i++) {
      const dx = x - pivotX(i) - Math.sin(s.a[i]) * len
      const dy = y - pivotY - Math.cos(s.a[i]) * len
      if (dx * dx + dy * dy < near) {
        near = dx * dx + dy * dy
        best = i
      }
    }
    if (best < 0) return
    e.preventDefault() // no text selection or scrolling while pulling a ball
    s.held = best
    s.heldW = 0
    e.currentTarget.style.cursor = 'grabbing'
    wake()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!enabled || !dir || s.a.length !== n || s.held >= 0) return
    e.preventDefault()
    // knock the end ball outwards, a bit harder each press
    s.e0 = clamp(s.e0 * 1.5, energyAt(0.6), energyAt(1.2))
    s.a.fill(0)
    s.w.fill(0)
    s.w[dir < 0 ? 0 : n - 1] = dir * Math.sqrt(2 * s.e0)
    wake()
  }

  return (
    <span
      ref={host}
      role="progressbar"
      aria-label={label}
      aria-busy="true"
      tabIndex={enabled ? 0 : undefined}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={className}
      data-antic=""
      style={{
        position: 'relative',
        display: 'inline-block',
        width: size,
        height,
        verticalAlign: 'middle',
        cursor: enabled ? 'grab' : undefined,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        ...style,
      }}
    >
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -PAD_Y,
          left: -padX,
          width: `calc(100% + ${padX * 2}px)`,
          height: `calc(100% + ${PAD_Y * 2}px)`,
          pointerEvents: 'none',
        }}
      />
    </span>
  )
}
