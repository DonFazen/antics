import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PointerChaserCritterProps extends AnticProps {
  /** The area the critter lives in. It only follows the pointer while it is over this. */
  children: ReactNode
  /** Body colour. */
  color?: string
  /** Colour of the eyes and the thin outline. */
  ink?: string
  /** Body radius in px. Default 11. */
  size?: number
  /** How far from the pointer it hovers, in px, so it never covers what you point at. Default 34. */
  gap?: number
  className?: string
  style?: CSSProperties
}

const PUFF = 1.2 // seconds a poke keeps it puffed up

/**
 * A small winged puffball that naps in the top right corner of the wrapped
 * area. Move the pointer in and it flits after it, overshooting on sharp
 * turns, then hovers a little way off and dozes if you stop. Creep up and
 * poke it: it puffs up like a startled pufferfish and darts away.
 */
export function PointerChaserCritter({
  children,
  color = '#ffb347',
  ink = '#20232e',
  size = 11,
  gap = 34,
  className,
  style,
  ...schedule
}: PointerChaserCritterProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ x: -1, y: 0, vx: 0, vy: 0, lx: 0, ly: 0, still: 9, doze: 9, puff: 0, down: false, w: 0 }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const R = size
    const edge = R + 8
    const hx = w - R * 3.2
    const hy = R * 3.2
    const inside = pointer.inside && !reduced
    // first frame, or a resize while it naps at home: sit in the corner
    if (s.x < 0 || (w !== s.w && s.doze > 0.7 && !inside)) {
      s.x = hx
      s.y = hy
    }
    s.w = w

    let tx = hx
    let ty = hy
    let lookX = 0
    let lookY = 0
    if (inside) {
      const dx = s.x - pointer.x
      const dy = s.y - pointer.y
      const d = Math.hypot(dx, dy) || 1
      if (pointer.x !== s.lx || pointer.y !== s.ly) s.still = 0
      if (pointer.down && !s.down && d < R + 9) {
        // poked: puff up and dart away from the finger
        s.puff = PUFF
        s.vx += (dx / d) * 380
        s.vy += (dy / d) * 380 - 120
        s.still = 0
      }
      // Stop short of the pointer. Inside the dead band it stays where it is,
      // so a slow approach can reach it.
      const reach = s.puff > 0 ? 96 : d > gap * 1.35 ? gap : d
      tx = pointer.x + (dx / d) * reach
      ty = pointer.y + (dy / d) * reach
      lookX = -dx / d
      lookY = -dy / d
    }
    s.lx = pointer.x
    s.ly = pointer.y
    s.down = pointer.down
    s.still += dt
    tx = clamp(tx, edge, Math.max(edge, w - edge))
    ty = clamp(ty, edge, Math.max(edge, h - edge))

    // a slightly loose spring: it overshoots a little and swings round on sharp turns
    const k = s.puff > 0 ? 70 : 34
    s.vx += ((tx - s.x) * k - s.vx * 8.5) * dt
    s.vy += ((ty - s.y) * k - s.vy * 8.5) * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.puff = Math.max(0, s.puff - dt)

    const calm =
      Math.abs(s.vx) + Math.abs(s.vy) < 5 &&
      Math.abs(tx - s.x) + Math.abs(ty - s.y) < 2 &&
      !s.puff &&
      (!inside || s.still > 2.5)
    s.doze = calm ? s.doze + dt : 0
    const awake = 1 - clamp(s.doze / 0.7, 0, 1)
    // inflates fast, lets the air out slowly
    const p = clamp((PUFF - s.puff) * 7, 0, 1) * clamp(s.puff * 3, 0, 1)
    const r = R * (1 + 0.5 * p)
    const y = s.y + Math.sin(t * 5) * 2.5 * awake

    ctx.save()
    ctx.translate(s.x, y)
    ctx.rotate(clamp(s.vx * 0.0007, -0.4, 0.4))
    ctx.lineCap = 'round'
    ctx.strokeStyle = ink
    ctx.lineWidth = 1

    /* wings, behind the body */
    const flap = Math.sin(t * 34) * 0.55 * awake
    ctx.fillStyle = '#fff'
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath()
      ctx.ellipse(side * r * 0.95, -r * 0.55, R * 0.8, R * 0.38, -side * (0.5 + flap), 0, TAU)
      ctx.globalAlpha = 0.8
      ctx.fill()
      ctx.globalAlpha = 0.3
      ctx.stroke()
    }

    /* body */
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.globalAlpha = 1
    ctx.fill()
    ctx.globalAlpha = 0.3
    ctx.stroke()

    /* a two-hair tuft, plus bristles all round while puffed */
    ctx.globalAlpha = 1
    ctx.strokeStyle = color
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-1, -r)
    ctx.lineTo(-R * 0.35, -r - R * 0.5)
    ctx.moveTo(1, -r)
    ctx.lineTo(R * 0.3, -r - R * 0.6)
    if (p > 0.05) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.26
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        ctx.lineTo(Math.cos(a) * (r + R * 0.45 * p), Math.sin(a) * (r + R * 0.45 * p))
      }
    }
    ctx.stroke()

    /* face: eyes follow the pointer, close for a blink or a nap, go wide when poked */
    const shut = awake < 0.5 || (!p && t % 3.4 < 0.12)
    const ey = -r * 0.12 + lookY * R * 0.16
    ctx.fillStyle = ctx.strokeStyle = ink
    ctx.lineWidth = 1.5
    for (let side = -1; side <= 1; side += 2) {
      const ex = side * r * 0.42 + lookX * R * 0.16
      ctx.beginPath()
      if (shut) {
        ctx.arc(ex, ey - R * 0.1, R * 0.2, 0.1 * Math.PI, 0.9 * Math.PI)
        ctx.stroke()
      } else {
        ctx.arc(ex, ey, R * (p ? 0.25 : 0.17), 0, TAU)
        ctx.fill()
      }
    }
    ctx.fillStyle = '#ff6f8b'
    ctx.globalAlpha = 0.45
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath()
      ctx.arc(side * r * 0.68, r * 0.3, R * 0.17, 0, TAU)
      ctx.fill()
    }
    ctx.restore()

    if (!awake) {
      ctx.fillStyle = color
      ctx.globalAlpha = 0.8
      ctx.font = `700 ${R}px sans-serif`
      ctx.fillText('z', s.x + R * 1.2, y - R * 1.1)
      ctx.font = `700 ${R * 0.7}px sans-serif`
      ctx.fillText('z', s.x + R * 1.9, y - R * 1.9)
      ctx.globalAlpha = 1
    }
    return awake > 0 && !reduced
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
