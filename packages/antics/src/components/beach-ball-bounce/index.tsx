import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface BeachBallBounceProps extends AnticProps {
  /** The element whose top edge the ball bounces on. */
  children: ReactNode
  /** Ball diameter, in px. Default 34. */
  size?: number
  /** Height of the play area above the element, in px. Default 170. */
  height?: number
  /** Panel colours, going round the ball. Default red, yellow and blue with white between. */
  colors?: readonly string[]
  /** Show the rally counter by the top edge. Default true. */
  counter?: boolean
  /** Colour of the counter text. Default a grey that reads on dark and light pages. */
  ink?: string
  /** Called on every hit with the number of hits since the ball last touched down. */
  onRally?: (count: number) => void
  className?: string
  style?: CSSProperties
}

const G = 1100
const HAND = 9 // the cursor bats like a small round paddle
const PANELS = ['#ff5d5d', '#ffffff', '#ffd23f', '#ffffff', '#3fa7ff', '#ffffff'] as const

/**
 * A beach ball drops onto the top edge of whatever you wrap and bounces there.
 * Bat it with the cursor (or click it) to keep it in the air; a small counter
 * tracks the rally and your best. Left alone it rolls to a stop and sleeps.
 */
export function BeachBallBounce({
  children,
  size = 34,
  height = 170,
  colors = PANELS,
  counter = true,
  ink = '#9aa7bd',
  onRally,
  className,
  style,
  ...schedule
}: BeachBallBounceProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    init: false,
    touch: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0.6,
    sq: 0,
    rally: 0,
    best: 0,
    cool: 0,
    pop: 0,
    wasDown: false,
    /** Where the cursor was last frame. */
    hx: -1e4,
    hy: -1e4,
    shade: null as CanvasGradient | null,
    shadeR: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const r = size / 2
    if (w < size * 2) return false
    const fy = height - r // where the ball's centre is when it sits on the element
    let live = false

    if (!s.init) {
      s.init = true
      s.x = w * 0.3
      s.y = reduced ? fy : -r
      s.touch = matchMedia('(hover: none)').matches
      s.vx = reduced ? 0 : 80
    }

    if (reduced) {
      s.x = clamp(s.x, r, w - r)
      s.y = fy
      s.sq = s.pop = 0
    } else {
      /* the cursor */
      const { x: px, y: py } = pointer
      const dx = s.x - px
      const dy = s.y - py
      const d = Math.hypot(dx, dy) || 1
      const R = r + HAND
      const sx = px - s.hx
      const sy = py - s.hy
      const far = sx * sx + sy * sy
      const speed = Math.hypot(pointer.vx, pointer.vy)
      const press = pointer.down && !s.wasDown
      s.wasDown = pointer.down
      s.cool -= dt
      let hit = false
      // the way the ball gets knocked, once touched
      let nx = 0
      let ny = 0
      if (far > 0 && far < 4e5) {
        // follow the whole path since the last frame, so a fast swing cannot skip over the ball
        const fx = s.hx - s.x
        const fy0 = s.hy - s.y
        const b = fx * sx + fy0 * sy
        const c = fx * fx + fy0 * fy0 - R * R
        const q = b * b - far * c
        if (c <= 0) {
          // it started on the ball: carry it the way the hand goes
          const l = Math.sqrt(far)
          nx = sx / l
          ny = sy / l
        } else if (b < 0 && q >= 0 && -b - Math.sqrt(q) <= far) {
          const u = (-b - Math.sqrt(q)) / far
          nx = -(fx + sx * u) / R
          ny = -(fy0 + sy * u) / R
        }
      }
      if (!nx && !ny && d < R) {
        nx = dx / d
        ny = dy / d
      }
      s.hx = px
      s.hy = py
      // a finger that has lifted is not a hand, and a gentle cursor may settle on a resting ball to click it
      const hand = (nx || ny) && s.cool <= 0 && (pointer.down || !s.touch) && (speed > 260 || s.y < fy - 1 || Math.abs(s.vx) > 60)
      if (press && d < r + 14) {
        // a click is a kick, up and away from where it was pressed
        s.vy = -rand(480, 600)
        s.vx += clamp(dx * 10, -170, 170) + rand(-40, 40)
        hit = true
      } else if (hand) {
        const vn = (s.vx - pointer.vx) * nx + (s.vy - pointer.vy) * ny
        if (vn < 0) {
          // bounce off the hand; a moving hand always gives a decent pop, a parked one just deflects
          const swing = speed > 40
          const j = Math.max(-1.8 * vn, swing ? 240 : 0)
          s.vx += nx * j
          s.vy += ny * j - (swing ? 90 + j * 0.3 : 0)
          hit = true
        }
      }
      if (hit) {
        s.cool = 0.14
        s.pop = 1
        s.best = Math.max(s.best, ++s.rally)
        onRally?.(s.rally)
      }

      /* flight */
      const top = Math.sqrt(2 * G * Math.max(0, s.y - r)) // fast enough to just reach the top of the play area
      s.vx = clamp(s.vx - s.vx * 0.25 * dt, -700, 700)
      s.vy = clamp(s.vy + G * dt, -top, 900)
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.x < r || s.x > w - r) {
        s.x = clamp(s.x, r, w - r)
        s.vx *= -0.7
      }
      live = true
      // only on the way down: the first frame after a sleep has no duration, and must not swallow a kick
      if (s.y >= fy && s.vy >= 0) {
        s.y = fy
        s.rally = 0
        if (s.vy > 70) {
          s.sq = Math.min(0.28, s.vy / 2200)
          s.vy *= -0.66
        } else {
          // rolling along the edge until friction wins
          s.vy = 0
          s.vx -= s.vx * 2 * dt
          if (Math.abs(s.vx) < 5) s.vx = 0
          live = s.vx !== 0 || s.sq > 0.004 || s.pop > 0
        }
      }
      s.rot += (s.vx / r) * dt
      s.sq -= s.sq * Math.min(1, dt * 14)
      s.pop = Math.max(0, s.pop - dt * 5)
    }

    ctx.clearRect(0, 0, w, h)

    /* shadow on the element's edge, tighter and fainter the higher the ball is */
    const lift = clamp((fy - s.y) / height, 0, 1)
    ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - lift * 0.8)})`
    ctx.beginPath()
    ctx.ellipse(s.x, height + 1, r * (0.9 - lift * 0.4), 2.5, 0, 0, TAU)
    ctx.fill()

    if (counter && s.best) {
      ctx.font = `600 ${12 + s.pop * 4}px system-ui,sans-serif`
      ctx.textAlign = 'right'
      ctx.fillStyle = ink
      ctx.fillText(s.rally > 1 ? `rally ${s.rally}` : `best ${s.best}`, w - 6, height - 8)
    }

    /* the ball: six panels fanning out from a pole that turns as it rolls */
    ctx.save()
    ctx.translate(s.x, s.y + r * s.sq)
    ctx.scale(1 + s.sq * 0.6, 1 - s.sq)
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.clip()
    const ox = Math.cos(s.rot) * r * 0.38
    const oy = Math.sin(s.rot) * r * 0.38
    for (let i = 0; i < 6; i++) {
      const a = s.rot + (i * TAU) / 6
      ctx.fillStyle = colors[i % colors.length]
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.arc(ox, oy, r * 2, a, a + TAU / 6 + 0.03)
      ctx.fill()
    }
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(ox, oy, r * 0.17, 0, TAU)
    ctx.fill()
    if (!s.shade || s.shadeR !== r) {
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05)
      g.addColorStop(0, 'rgba(255,255,255,.5)')
      g.addColorStop(0.45, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(0,10,40,.36)')
      s.shade = g
      s.shadeR = r
    }
    ctx.fillStyle = s.shade
    ctx.fillRect(-r, -r, size, size)
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(0,0,0,.3)'
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.stroke()
    ctx.restore()

    return live
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[height, 0, 0, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
