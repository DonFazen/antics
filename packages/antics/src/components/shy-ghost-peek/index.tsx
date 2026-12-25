import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ShyGhostPeekProps extends AnticProps {
  /** The card the ghosts hide behind. */
  children: ReactNode
  /** How many ghosts, 1 to 4. Default 2. */
  count?: number
  /** How far around the card they may roam, in px. Default 80. */
  reach?: number
  /** Corner radius of the wrapped card, so they slip behind it cleanly. Default 12. */
  radius?: number
  /** Ghost colour. */
  color?: string
  /** Eye colour. */
  eyes?: string
  /** Called when a ghost reaches the cursor and says boo. */
  onBoo?: () => void
  className?: string
  style?: CSSProperties
}

interface Ghost {
  /** Home: which edge (0 top, 1 left, 2 right) and how far along it, 0 to 1. */
  edge: number
  along: number
  x: number
  y: number
  /** 0 hidden behind the card, about 0.7 peeking, 1.3 fully out. */
  peek: number
  /** 0 at home, 1 creeping, 2 boo, 3 fading. */
  mode: number
  t: number
  duck: number
}

const OUT = 1.3
const PEEK = 0.72

/**
 * Small ghosts peek out from behind a card. They duck when the cursor rushes
 * at them, but hold it still and one creeps out and sneaks up on it: move and
 * it freezes, stay still and it gets all the way there and says boo.
 */
export function ShyGhostPeek({
  children,
  count = 2,
  reach = 80,
  radius = 12,
  color = '#f1f4ff',
  eyes = '#1c2233',
  onBoo,
  className,
  style,
  ...schedule
}: ShyGhostPeekProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    ghosts: [] as Ghost[],
    still: 0,
    armed: false, // the cursor has moved since the last boo
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const bw = w - reach * 2
    const bh = h - reach * 2
    const n = clamp(count | 0, 1, 4)
    ctx.clearRect(0, 0, w, h)
    if (bw < 40) return false
    while (s.ghosts.length < n) {
      const i = s.ghosts.length
      s.ghosts.push({ edge: [0, 2, 1, 0][i], along: [0.26, 0.5, 0.4, 0.8][i], x: 0, y: 0, peek: PEEK, mode: 0, t: 0, duck: 0 })
    }
    s.ghosts.length = n

    const speed = Math.hypot(pointer.vx, pointer.vy)
    const moving = speed > 45
    if (moving) {
      s.still = 0
      s.armed = true
    } else s.still += dt

    // only one ghost is brave at a time: the one nearest the cursor
    let hunter = -1
    let best = 1e9
    for (let i = 0; i < n; i++) {
      const g = s.ghosts[i]
      const d = Math.hypot(pointer.x - g.x, pointer.y - g.y)
      if (g.mode) {
        hunter = i
        break
      }
      if (g.duck <= 0 && d < best) {
        best = d
        hunter = i
      }
    }
    const go = !reduced && s.armed && s.still > 0.5 && pointer.inside
    // stay awake while the cursor rests: something is about to come out
    let busy = !reduced && s.armed && pointer.inside

    for (let i = 0; i < n; i++) {
      const g = s.ghosts[i]
      const top = !g.edge
      const nx = top ? 0 : g.edge * 2 - 3
      const hx = top ? reach + 20 + (bw - 40) * g.along : g.edge < 2 ? reach : reach + bw
      const hy = top ? reach : reach + 16 + (bh - 32) * g.along
      const dx = pointer.x - g.x
      const dy = pointer.y - g.y
      const d = Math.hypot(dx, dy) || 1
      let face = 0
      let alpha = 1
      let pop = 1

      if (!reduced) {
        if (g.mode < 1) {
          if (moving && speed > 140 && d < 64) g.duck = 1.4
          g.duck -= dt
          const want = g.duck > 0 ? 0 : PEEK
          g.peek += (want - g.peek) * Math.min(1, dt * (want ? 4 : 13))
          if (g.duck > 0 || Math.abs(want - g.peek) > 0.01) busy = true
          if (go && hunter === i && g.peek > 0.5) g.mode = 1
        } else if (g.mode < 2) {
          busy = true
          if (g.peek < OUT) {
            // climbing out; any movement sends it straight back
            g.peek += dt * 2.6
            if (moving) g.mode = 0
          } else if (!pointer.inside || (moving && d < 48)) {
            g.mode = 3
            g.t = 0
          } else if (moving) face = 1
          else if (d < 15) {
            g.mode = 2
            g.t = 0
            s.armed = false
            onBoo?.()
          } else {
            // hurries across a wide card, tiptoes for the last stretch
            const step = (50 + d * 0.6) * dt
            const sway = Math.sin(t * 5 + i) * 0.5
            g.x += ((dx - dy * sway) / d) * step
            g.y += ((dy + dx * sway) / d) * step
          }
        } else if (g.mode < 3) {
          busy = true
          face = 2
          g.t += dt
          pop = 1 + 0.28 * Math.sin(Math.min(1, g.t / 0.35) * Math.PI)
          if (g.t > 1.25) {
            g.mode = 3
            g.t = 0
          }
        } else {
          busy = true
          face = 1
          g.t += dt
          alpha = 1 - g.t / 0.45
          if (alpha <= 0) {
            // gone; it turns up again behind some other edge
            g.edge = (rand(0, 4) | 0) % 3
            g.along = rand(0, 1)
            g.mode = g.peek = 0
            g.duck = rand(0.5, 1.2)
            continue
          }
        }
      }

      const free = g.mode && g.peek >= OUT
      if (!free) {
        const out = g.peek * 28 - 14
        g.x = hx + nx * out
        g.y = hy - (top ? out : 0)
      }
      ctx.save()
      if (!free) {
        // still behind the card: hide whatever the card would cover
        ctx.beginPath()
        ctx.rect(0, 0, w, h)
        if (ctx.roundRect) ctx.roundRect(reach, reach, bw, bh, radius)
        else ctx.rect(reach, reach, bw, bh)
        ctx.clip('evenodd')
      }
      ctx.globalAlpha = Math.max(0, alpha)
      ctx.translate(g.x, g.y + (free && !face ? Math.sin(t * 3 + i) * 1.5 : 0))
      ghost(ctx, pop, face, free && !face ? t * 6 + i : i, color, eyes)
      if (g.mode === 2) {
        ctx.globalAlpha = clamp((1.25 - g.t) * 3, 0, 1)
        ctx.fillStyle = color
        ctx.font = '700 13px system-ui,sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('boo!', 0, -22 - 8 * Math.min(1, g.t * 2))
      }
      ctx.restore()
    }
    return busy
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={reach} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** A ghost centred on the origin. `face`: 0 calm, 1 startled, 2 delighted. */
function ghost(ctx: CanvasRenderingContext2D, scale: number, face: number, wave: number, color: string, eyes: string) {
  const R = 11
  ctx.scale(scale, scale)
  ctx.beginPath()
  ctx.moveTo(-R, 13)
  ctx.arc(0, 0, R, Math.PI, 0)
  ctx.lineTo(R, 13)
  for (let j = 0; j < 3; j++) {
    const x = R - (j * 2 * R) / 3
    ctx.quadraticCurveTo(x - R / 3 + Math.sin(wave + j) * 1.6, 19, x - (2 * R) / 3, 13)
  }
  ctx.fillStyle = color
  ctx.fill()
  // a cool hairline keeps a white ghost readable on a light page
  ctx.strokeStyle = 'rgba(110,125,170,.5)'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.fillStyle = ctx.strokeStyle = eyes
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let sx = -4; sx <= 4; sx += 8) {
    if (face > 1) {
      ctx.moveTo(sx - 2.2, -1)
      ctx.arc(sx, -1, 2.2, Math.PI, 0)
    } else {
      ctx.moveTo(sx, -2)
      ctx.ellipse(sx, -2, face ? 2.7 : 1.7, face ? 2.9 : 2.4, 0, 0, TAU)
    }
  }
  if (face > 1) ctx.stroke()
  else ctx.fill()
  if (face) {
    ctx.beginPath()
    if (face > 1) ctx.arc(0, 3.5, 3, 0, Math.PI)
    else ctx.arc(0, 5.5, 1.6, 0, TAU)
    ctx.fill()
  }
}
