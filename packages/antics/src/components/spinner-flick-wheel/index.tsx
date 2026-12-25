import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { TAU, clamp, lerp, prefersReducedMotion, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpinnerFlickWheelProps extends AnticProps {
  /** The wait is over: the spinner is replaced by `children` in the same render. */
  done?: boolean
  /** What to show once `done` is true. */
  children?: ReactNode
  /** Diameter in px. Default 44. */
  size?: number
  /** Ring thickness in px. Default `size / 9`, at least 3. */
  thickness?: number
  /** Arc colour. Default a soft blue that reads on dark and light pages. */
  color?: string
  /** Colour of the ring behind the arc. */
  trackColor?: string
  /** Idle speed in turns per second. Default 1.1. */
  speed?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const PAD = 4 // canvas reach outside the ring, for round caps
const MAX_SPEED = 46 // rad/s
const FRICTION = 0.85 // how quickly a flick eases back to idle, per second
const MAX_TAIL = TAU * 0.8
const TAIL_KNEE = 11.5 // rad/s at which the tail is half its longest
const STUB = 0.2 // rad of arc left on each side of the head when standing still

/**
 * A ring spinner you can grab and flick like a fidget spinner. It carries
 * momentum, loses it to friction and eases back to its idle speed; the arc
 * stretches the faster it goes. The moment `done` is true it is gone.
 */
export function SpinnerFlickWheel({
  done = false,
  children,
  size = 44,
  thickness,
  color = '#6ea8fe',
  trackColor = 'rgba(128,140,165,.28)',
  speed = 1.1,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SpinnerFlickWheelProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ rot: -TAU / 4, vel: 0, held: false, last: NaN, press: 0, begun: false }).current
  const thick = thickness ?? Math.max(3, size / 9)

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const cx = w / 2
    const cy = h / 2
    const idle = speed * TAU
    if (!s.begun) {
      s.begun = true
      s.vel = idle
    }

    if (s.held) {
      const dx = pointer.x - cx
      const dy = pointer.y - cy
      if (dx * dx + dy * dy > 16) {
        // follow the finger around the centre and remember how fast it went
        const a = Math.atan2(dy, dx)
        if (s.last === s.last) {
          let d = a - s.last
          d -= TAU * Math.round(d / TAU)
          s.rot += d
          // the last bit of a quick flick can arrive together with the release
          if (dt > 0 && (d || pointer.down)) s.vel = lerp(s.vel, clamp(d / dt, -MAX_SPEED, MAX_SPEED), 0.35)
        }
        s.last = a
      }
      if (!pointer.down) {
        s.held = false
        if (host.current) host.current.style.cursor = 'grab'
      }
    } else if (!reduced) {
      s.vel += (idle - s.vel) * (1 - Math.exp(-dt * FRICTION))
      s.rot += s.vel * dt
    }
    s.rot %= TAU
    s.press = reduced ? +s.held : lerp(s.press, +s.held, 1 - Math.exp(-dt * 18))

    const r = ((Math.min(w, h) - PAD * 2 - thick) / 2) * (1 - 0.07 * s.press)
    ctx.clearRect(0, 0, w, h)
    if (r <= 0) return false

    // The tail trails behind the direction of travel and shrinks to a stub at rest.
    const v = reduced ? idle : s.vel
    const tail = (MAX_TAIL * v) / (Math.abs(v) + TAIL_KNEE)
    const lo = s.rot - Math.max(tail, 0) - STUB
    const hi = s.rot + Math.max(-tail, 0) + STUB
    ctx.lineCap = 'round'
    ctx.lineWidth = thick
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.arc(cx, cy, r, lo, hi)
    ctx.stroke()

    // Fade the tail by erasing it with a conic gradient, so any CSS colour works.
    if (ctx.createConicGradient) {
      const f = (hi - lo) / TAU
      const mid = (f + 1) / 2
      const fade = 0.92 * Math.min(1, Math.abs(tail) / 1.4)
      const atLo = `rgba(0,0,0,${tail >= 0 ? fade : 0})`
      const atHi = `rgba(0,0,0,${tail >= 0 ? 0 : fade})`
      const g = ctx.createConicGradient(lo, cx, cy)
      g.addColorStop(0, atLo)
      g.addColorStop(f, atHi)
      g.addColorStop(mid, atHi)
      g.addColorStop(mid, atLo)
      g.addColorStop(1, atLo)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = g
      ctx.lineWidth = thick + 2
      ctx.stroke()
    }

    ctx.globalCompositeOperation = 'destination-over'
    ctx.strokeStyle = trackColor
    ctx.lineWidth = thick
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, TAU)
    ctx.stroke()
    ctx.globalCompositeOperation = 'source-over'
    return !reduced
  }

  // The loop runs whenever we are waiting; `enabled` only switches the toy on.
  const { ref, wake } = useAnticCanvas(draw, !done)

  if (done) return <>{children}</>

  const onPointerDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!enabled || e.button) return
    e.preventDefault() // no text selection or scrolling while spinning it
    s.held = true
    s.last = NaN
    e.currentTarget.style.cursor = 'grabbing'
    wake()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!enabled || !dir) return
    e.preventDefault()
    if (prefersReducedMotion()) s.rot += dir * 0.6
    else s.vel = clamp(s.vel + dir * 18, -MAX_SPEED, MAX_SPEED)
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
        height: size,
        verticalAlign: 'middle',
        borderRadius: '50%',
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
          top: -PAD,
          left: -PAD,
          width: `calc(100% + ${PAD * 2}px)`,
          height: `calc(100% + ${PAD * 2}px)`,
          pointerEvents: 'none',
        }}
      />
    </span>
  )
}
