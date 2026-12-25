import { useEffect, useRef, type CSSProperties } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface RouteBarCometProps extends AnticProps {
  /** A navigation is pending. The bar exists only while this is true. */
  loading: boolean
  /** Real progress, 0 to 1, if the router knows it. Without it the comet sweeps across on a loop. */
  value?: number
  /** Bar thickness in px. Default 3. */
  height?: number
  /** Bar and spark colour. */
  color?: string
  /** `"fixed"` pins it to the top of the viewport, `"absolute"` to the nearest positioned ancestor. Default `"fixed"`. */
  position?: 'fixed' | 'absolute'
  /** How close the pointer has to come, in px, for the bar to bend towards it. Default 110. */
  reach?: number
  /** Stacking order. Default 9999. */
  zIndex?: number
  /** Accessible name. Default "Loading page". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

const MAX_SPARKS = 48
const BUMP = 64 // half width of the bend, in px
const SWEEP = 1.9 // seconds per pass when there is no value

/**
 * The thin route-loading bar at the top of the page, with a glowing comet
 * head. Bring the cursor near and the bar bends towards it like a plucked
 * string while the head sheds sparks at the pointer. It is gone in the same
 * render the navigation commits.
 */
export function RouteBarComet({
  loading,
  value,
  height = 3,
  color = '#6ea8fe',
  position = 'fixed',
  reach = 110,
  zIndex = 9999,
  label = 'Loading page',
  className,
  style,
  ...schedule
}: RouteBarCometProps) {
  const enabled = useEnabled(schedule)
  const known = value != null
  const v = clamp(value || 0, 0, 1)
  const depth = reach + 20 // canvas height: room for the bend and falling sparks
  const s = useRef({ sparks: [] as Spark[], shown: -1, dip: 0, dipV: 0, cx: 0, clock: 0, emit: 0 }).current
  if (!loading) {
    s.shown = -1
    s.clock = s.dip = s.dipV = 0
    s.sparks.length = 0
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const base = height / 2
    ctx.lineWidth = height
    ctx.strokeStyle = ctx.fillStyle = ctx.shadowColor = color

    if (reduced) {
      // a plain still bar: the real value, or a steady stripe when it is unknown
      ctx.globalAlpha = known ? 1 : 0.6
      ctx.fillRect(0, 0, known ? v * w : w, height)
      ctx.globalAlpha = 1
      return false
    }

    s.clock += dt
    s.shown = !known || s.shown < 0 || v < s.shown ? v : s.shown + (v - s.shown) * Math.min(1, dt * 12)
    // where the comet's head and the end of its tail are
    const u = (s.clock % SWEEP) / SWEEP
    const head = known ? s.shown * w : w * (-0.1 + 1.5 * u * u * (3 - 2 * u))
    const tail = known ? 0 : head - w * 0.3

    // The bar is a string: it bows towards a nearby pointer and twangs back when it leaves.
    const near = enabled && pointer.y >= 0 && pointer.y < reach && pointer.x > -BUMP && pointer.x < w + BUMP
    const want = near ? pointer.y * 0.8 * Math.pow(1 - pointer.y / reach, 2) : 0
    if (near) s.cx += (pointer.x - s.cx) * (Math.abs(s.dip) < 0.5 ? 1 : Math.min(1, dt * 16))
    s.dipV += ((want - s.dip) * 260 - s.dipV * 11) * dt
    s.dip += s.dipV * dt
    const bent = Math.abs(s.dip) > 0.05 || Math.abs(s.dipV) > 0.5
    const yAt = (x: number) => (bent ? base + s.dip * Math.exp(-(((x - s.cx) / BUMP) ** 2)) : base)

    /* the bar */
    const from = Math.max(tail, 0)
    const to = Math.min(head, w)
    if (to > from) {
      const step = bent || !known ? 6 : to - from
      for (let x = from; x < to; x += step) {
        const x2 = Math.min(x + step, to)
        // a sweeping comet fades out towards the end of its tail
        ctx.globalAlpha = known ? 1 : Math.pow(clamp((x2 - tail) / (head - tail), 0, 1), 1.6)
        ctx.beginPath()
        ctx.moveTo(x - 0.5, yAt(x))
        ctx.lineTo(x2, yAt(x2))
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    /* the head */
    const hy = yAt(head)
    const seen = head > -10 && head < w + 10 && (!known || s.shown > 0)
    if (seen) {
      ctx.shadowBlur = 10 + Math.sin(s.clock * 6) * 3
      ctx.beginPath()
      ctx.arc(head, hy, height * 0.9 + 0.6, 0, TAU)
      ctx.fill()
      ctx.fill() // twice for a stronger glow
      ctx.shadowBlur = 0
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      ctx.beginPath()
      ctx.arc(head, hy, height * 0.45, 0, TAU)
      ctx.fill()
      ctx.fillStyle = color

      // Sparks: a slow trickle off the tail, a shower towards a nearby pointer.
      const dx = pointer.x - head
      const dy = pointer.y - hy
      const dist = Math.hypot(dx, dy)
      const close = near && dist < reach
      s.emit += dt * (close ? 46 : 7)
      while (s.emit >= 1) {
        s.emit--
        if (s.sparks.length >= MAX_SPARKS) continue
        const pull = close ? rand(0.6, 1.9) : 0
        s.sparks.push({
          x: head,
          y: hy,
          vx: (close ? dx * pull : 0) + rand(-70, known ? 10 : -20),
          vy: (close ? dy * pull : 0) + rand(-6, 38),
          life: rand(0.45, 0.95),
        })
      }
    }

    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i]
      p.life -= dt
      if (p.life <= 0 || p.y > h) {
        s.sparks[i] = s.sparks[s.sparks.length - 1]
        s.sparks.pop()
        continue
      }
      p.vy += 70 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = Math.min(1, p.life * 2.2)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 0.7 + p.life, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return true
  }

  // The bar itself is not optional while a route loads; `enabled` only switches the toy on.
  const { ref, wake } = useAnticCanvas(draw, loading)
  useEffect(() => wake(), [v, known])

  if (!loading) return null

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-busy="true"
      aria-valuemin={known ? 0 : undefined}
      aria-valuemax={known ? 100 : undefined}
      aria-valuenow={known ? Math.round(v * 100) : undefined}
      className={className}
      data-antic=""
      style={{ position, top: 0, left: 0, right: 0, height, pointerEvents: 'none', zIndex, ...style }}
    >
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: depth, pointerEvents: 'none' }}
      />
    </div>
  )
}
