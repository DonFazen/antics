import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PatangFirkiTetherProps extends AnticProps {
  /** The element the spool and kite are docked on, usually a button. */
  children: ReactNode
  /** The two paper colours of the kite. */
  colors?: [string, string]
  /** Ribbon tail colour. */
  tailColor?: string
  /** Kite line colour. */
  lineColor?: string
  /** Wood colour of the spool. */
  spoolColor?: string
  /** How far above the element the kite can fly, in px. Default 220. */
  reach?: number
  className?: string
  style?: CSSProperties
}

const TAIL = 8 // points in the ribbon
const SEG = 6 // px between them
const FIN = 20 // kite centre to the bottom of its tail fin
const DEFAULT_COLORS: [string, string] = ['#ff4f79', '#ffd23f']

/**
 * A paper kite and its spool sit on top of whatever you wrap. Move the cursor
 * above it and the kite takes off on a line that runs through your hand: it
 * trails behind, bobs in the gusts, and dips when you press to tug the line.
 */
export function PatangFirkiTether({
  children,
  colors = DEFAULT_COLORS,
  tailColor = '#38c6d9',
  lineColor = 'rgba(170,180,200,.85)',
  spoolColor = '#c58a4a',
  reach = 220,
  className,
  style,
  ...schedule
}: PatangFirkiTetherProps) {
  const enabled = useEnabled(schedule)
  const side = Math.round(reach * 0.7)
  const s = useRef({
    ready: false,
    // kite
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: -0.38,
    // the hand holding the line: the cursor in flight, mid-line when docked
    hx: 0,
    hy: 0,
    len: 100,
    fly: 0,
    idle: 0,
    tail: new Float32Array(TAIL * 2),
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const bw = w - side * 2
    if (bw <= 0) return
    const ledge = reach // y of the element's top edge
    const restX = side + Math.min(18, bw * 0.25)
    const restY = ledge - FIN - 1
    const spX = side + bw - Math.min(20, bw * 0.25)
    const spY = ledge - 13 // where the line leaves the spool
    const T = s.tail

    /** Drag the ribbon behind the kite: each point follows the one before it. */
    const trail = (step: number, wind: number) => {
      T[0] = s.x - Math.sin(s.rot) * FIN
      T[1] = s.y + Math.cos(s.rot) * FIN
      for (let i = 1; i < TAIL; i++) {
        let x = T[i * 2] + Math.sin(t * 5 + i * 0.9) * 14 * wind * step
        let y = T[i * 2 + 1] + 55 * step
        const onLedge = x > side && x < side + bw
        if (onLedge && y > ledge - 1.5) {
          // lying on the element: drape along it instead of bunching up
          y = ledge - 1.5
          x += 40 * step
        }
        const dx = x - T[i * 2 - 2]
        const dy = y - T[i * 2 - 1]
        const d = Math.hypot(dx, dy) || 1
        x = T[i * 2 - 2] + (dx / d) * SEG
        y = T[i * 2 - 1] + (dy / d) * SEG
        T[i * 2] = x
        T[i * 2 + 1] = onLedge ? Math.min(y, ledge - 1.5) : y
      }
    }

    if (!s.ready || reduced) {
      // docked on the element, or (reduced motion) held still in the air
      s.ready = true
      s.x = reduced ? w / 2 - 40 : restX
      s.y = reduced ? ledge * 0.4 : restY
      s.rot = reduced ? -0.2 : -0.38
      s.hx = (s.x + spX) / 2 + (reduced ? 16 : 0)
      s.hy = (s.y + spY) / 2 + (reduced ? 26 : 0)
      for (let i = 0; i < TAIL; i++) {
        T[i * 2] = s.x + i * SEG
        T[i * 2 + 1] = s.y + FIN
      }
      if (reduced) for (let i = 0; i < 40; i++) trail(0.05, 0)
    }

    let keep = false
    if (!reduced) {
      const flying = pointer.inside
      const ease = (rate: number) => Math.min(1, dt * rate)
      s.fly += ((flying ? 1 : 0) - s.fly) * ease(5)
      // pressing reels the line in, which tugs the kite down towards the hand
      s.len += ((flying && pointer.down ? 46 : 100) - s.len) * ease(6)

      let tx = restX
      let ty = restY
      if (flying) {
        s.hx += (pointer.x - s.hx) * ease(18)
        // over the element itself the hand stays above it, so the line never crosses its label
        s.hy += (Math.min(pointer.y, ledge - 6) - s.hy) * ease(18)
        // above the hand, pushed about by two slow gusts
        tx = clamp(s.hx + Math.sin(t * 0.9) * 24 + Math.sin(t * 2.3 + 1) * 9, 18, w - 18)
        ty = clamp(s.hy - s.len + Math.sin(t * 1.7) * 9, 20, ledge - 30)
      } else {
        s.hx += ((s.x + spX) / 2 - s.hx) * ease(6)
        s.hy += ((s.y + spY) / 2 - s.hy) * ease(6)
      }
      // a loose spring in the air (so it overshoots and swings), a firm one to dock
      const k = flying ? 16 : 22
      const c = flying ? 3.4 : 8
      s.vx += ((tx - s.x) * k - s.vx * c) * dt
      s.vy += ((ty - s.y) * k - s.vy * c) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.y < 18) {
        // bump along the ceiling
        s.y = 18
        s.vy = Math.abs(s.vy) * 0.4
      }
      if (s.x < 18 || s.x > w - 18) {
        // and off the side walls, never out of view
        s.x = clamp(s.x, 18, w - 18)
        s.vx *= -0.4
      }
      // nose points away from the line and into the turn
      const lean = clamp(Math.atan2(s.x - s.hx, Math.max(1, s.hy - s.y)) * 0.7 + s.vx * 0.0016, -0.9, 0.9)
      s.rot += (lerp(-0.38, lean, s.fly) - s.rot) * ease(7)
      trail(dt, s.fly)

      const settled = !flying && Math.hypot(s.x - restX, s.y - restY) < 0.6 && Math.hypot(s.vx, s.vy) < 3
      s.idle = settled ? s.idle + dt : 0
      keep = s.idle < 1.5
    }

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'

    /* spool: two wooden cheeks, a wound barrel, a handle each side */
    ctx.fillStyle = colors[0]
    ctx.fillRect(spX - 7, ledge - 13, 14, 9)
    ctx.strokeStyle = 'rgba(255,255,255,.35)'
    ctx.lineWidth = 1
    ctx.beginPath()
    // the winding shifts as line pays out
    for (let x = (Math.hypot(s.x - spX, s.y - spY) * 0.25) % 3.5; x < 14; x += 3.5) {
      ctx.moveTo(spX - 7 + x, ledge - 13)
      ctx.lineTo(spX - 7 + x, ledge - 4)
    }
    ctx.stroke()
    ctx.fillStyle = spoolColor
    ctx.fillRect(spX - 10, ledge - 16, 3, 15)
    ctx.fillRect(spX + 7, ledge - 16, 3, 15)
    ctx.fillRect(spX - 17, ledge - 9.5, 7, 2)
    ctx.fillRect(spX + 10, ledge - 9.5, 7, 2)

    /* line: slack from spool to hand, then up to the kite */
    const slack = 3 + s.fly * (s.len - 40) * 0.3
    ctx.strokeStyle = lineColor
    ctx.beginPath()
    ctx.moveTo(spX, spY)
    ctx.quadraticCurveTo((spX + s.hx) / 2, Math.min((spY + s.hy) / 2 + slack, Math.max(ledge - 2, s.hy)), s.hx, s.hy)
    ctx.quadraticCurveTo((s.hx + s.x) / 2 - s.vx * 0.03, (s.hy + s.y) / 2 + 5 * s.fly, s.x, s.y)
    ctx.stroke()

    /* ribbon tail */
    ctx.strokeStyle = tailColor
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(T[0], T[1])
    for (let i = 1; i < TAIL; i++) ctx.lineTo(T[i * 2], T[i * 2 + 1])
    ctx.stroke()

    /* kite */
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.rot)
    for (let half = 0; half < 2; half++) {
      ctx.fillStyle = colors[half]
      ctx.beginPath()
      ctx.moveTo(0, -17)
      ctx.lineTo(half ? 13 : -13, -3)
      ctx.lineTo(0, 16)
      ctx.fill()
    }
    ctx.fillStyle = colors[0]
    ctx.beginPath()
    ctx.moveTo(0, 14)
    ctx.lineTo(5, FIN)
    ctx.lineTo(-5, FIN)
    ctx.fill()
    // spine and bow
    ctx.strokeStyle = 'rgba(40,20,30,.45)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, -17)
    ctx.lineTo(0, 16)
    ctx.moveTo(-13, -3)
    ctx.quadraticCurveTo(0, -15, 13, -3)
    ctx.stroke()
    ctx.restore()

    return keep
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[reach, side, 0, side]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
