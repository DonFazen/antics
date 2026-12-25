import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PinwheelSpinCornerProps extends AnticProps {
  /** The card the pinwheels are planted on. */
  children: ReactNode
  /** Where each pinwheel stands along the top edge, 0 (left) to 1 (right). Up to 6. Default `[0.07, 0.93]`. */
  at?: readonly number[]
  /** Radius of the largest pinwheel, in px. Default 20. */
  size?: number
  /** The four sail colours. */
  colors?: readonly string[]
  /** Stick colour. Default a pale wood. */
  stick?: string
  className?: string
  style?: CSSProperties
}

interface Wheel {
  rot: number
  /** Spin, in rad/s. */
  om: number
}

const MAX = 6
const SAILS = ['#ff6b6b', '#ffd166', '#4ecdc4', '#6c8cff'] as const
const CORNERS = [0.07, 0.93] as const

/**
 * Paper pinwheels stand on the top edge of whatever you wrap. Air moved by the
 * cursor spins them, one way or the other depending on which side it passes,
 * and so does scrolling. They keep their momentum and wind down slowly.
 */
export function PinwheelSpinCorner({
  children,
  at = CORNERS,
  size = 20,
  colors = SAILS,
  stick = '#c8b08a',
  className,
  style,
  ...schedule
}: PinwheelSpinCornerProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    wheels: [] as Wheel[],
    gust: 0,
    from: null as EventTarget | null,
    top: 0,
    wasDown: false,
  }).current
  const R = size
  const T = Math.ceil(R * 3.6 + 8)
  const S = Math.ceil(R * 1.5 + 4)

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const n = Math.min(at.length, MAX)
    const press = pointer.down && !s.wasDown
    s.wasDown = pointer.down
    const gust = clamp(s.gust, -90, 90)
    s.gust = 0
    let moving = false

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'

    for (let i = 0; i < n; i++) {
      const dir = i & 1 ? -1 : 1
      const wh = (s.wheels[i] ??= { rot: rand(0, TAU), om: reduced ? 0 : dir * rand(7, 10) })
      const r = R * (i & 1 ? 0.82 : 1)
      const f = clamp(at[i], 0, 1)
      const bx = S + f * (w - S * 2)
      const hx = bx + (f - 0.5) * R * 0.9 // sticks lean out towards the nearer side
      const hy = T - r * 2.5

      if (!reduced) {
        const dx = pointer.x - hx
        const dy = pointer.y - hy
        const d2 = dx * dx + dy * dy
        const reach = R * 4
        // moving air turns the wheel the way it sweeps round the hub
        if (d2 < reach * reach) {
          wh.om += ((dx * pointer.vy - dy * pointer.vx) / (d2 + R * R)) * 9 * dt * (1 - Math.sqrt(d2) / reach)
        }
        // a click on the wheel is a puff of breath
        if (press && d2 < r * r * 1.7) wh.om += (wh.om ? Math.sign(wh.om) : dir) * 14
        wh.om = clamp(wh.om + dir * gust * 0.05, -40, 40)
        // air drag, then a little bearing friction so it really stops
        wh.om -= wh.om * 0.35 * dt
        const fr = 0.3 * dt
        wh.om = Math.abs(wh.om) <= fr ? 0 : wh.om - Math.sign(wh.om) * fr
        wh.rot = (wh.rot + wh.om * dt) % TAU
        if (wh.om) moving = true
      }

      ctx.strokeStyle = stick
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(bx, T)
      ctx.lineTo(hx, hy)
      ctx.stroke()

      ctx.save()
      ctx.translate(hx, hy)
      ctx.rotate(wh.rot)
      ctx.lineWidth = 0.75
      ctx.strokeStyle = 'rgba(0,0,0,.22)'
      for (let j = 0; j < 4; j++) {
        // the flat half of the sail
        ctx.fillStyle = colors[j % colors.length]
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(r, 0)
        ctx.lineTo(r / 2, r / 2)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        // the half that curls over to the pin, catching the light
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(r / 2, r / 2)
        ctx.quadraticCurveTo(r * 0.04, r * 0.82, 0, 0)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.42)'
        ctx.fill()
        ctx.stroke()
        ctx.rotate(TAU / 4)
      }
      // spinning fast, the sails smear into a disc
      const blur = clamp((Math.abs(wh.om) - 12) / 60, 0, 0.3)
      if (blur) {
        ctx.fillStyle = `rgba(255,255,255,${blur})`
        ctx.beginPath()
        ctx.arc(0, 0, r * 0.95, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(0, 0, Math.max(1.8, r * 0.11), 0, TAU)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Scrolling, of the page or of anything inside it, is wind.
  useEffect(() => {
    if (!enabled) return
    const onScroll = (e: Event) => {
      const t = e.target
      const top = t instanceof Element ? t.scrollTop : window.scrollY
      if (t === s.from) s.gust += top - s.top
      s.from = t
      s.top = top
      wake()
    }
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => window.removeEventListener('scroll', onScroll, { capture: true })
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[T, S, 0, S]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
