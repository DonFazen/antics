import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FlytrapSnapCornerProps extends AnticProps {
  /** The card the flytrap grows on. */
  children: ReactNode
  /** Which top corner it grows near. Default "right". */
  corner?: 'left' | 'right'
  /** Colour of the jaws. Default a fresh green. */
  color?: string
  /** Colour of the stalk and base leaves. Default a deeper green. */
  stem?: string
  /** Colour inside the jaws. Default a pink red. */
  mouth?: string
  /** Colour of the fly. Default a pale grey; use a dark one on light pages. */
  fly?: string
  /** Scale of the plant. Default 1. */
  size?: number
  /** Keep a fly buzzing about for it to hunt. Default true. */
  flies?: boolean
  /** Called each time it catches a fly, with the running total. */
  onCatch?: (total: number) => void
  className?: string
  style?: CSSProperties
}

const TOP = 78
const SIDE = 20
const STALK = 30
const JAW = 17

/**
 * A flytrap on a top corner of whatever you wrap. Its jaws follow the fly
 * that follows your cursor: lead the fly in and it snaps, gulps and looks
 * pleased. Get the cursor too close and it snaps at that instead.
 */
export function FlytrapSnapCorner({
  children,
  corner = 'right',
  color = '#78c84e',
  stem = '#3f8c3b',
  mouth = '#e4567c',
  fly = '#d5dbe6',
  size = 1,
  flies = true,
  onCatch,
  className,
  style,
  ...schedule
}: FlytrapSnapCornerProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    on: false,
    phi: 0,
    /** How open the jaws are, 0 to 1, and how long they stay shut. */
    gape: 1,
    shut: 0,
    lunge: 0,
    glad: 0,
    caught: 0,
    fx: 0,
    fy: 0,
    fvx: 0,
    fvy: 0,
    fa: 0,
    fon: false,
    wait: 0.4,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 2 || h < 2) return
    const left = corner === 'left'
    const z = size
    const g = TOP
    const rx = left ? SIDE + 34 : w - SIDE - 34
    const ry = g - STALK * z
    const rest = -Math.PI / 2 + (left ? 0.5 : -0.5)
    const px = pointer.x
    const py = pointer.y
    // the cursor only counts while it is up in the air above the card
    const lure = !reduced && pointer.inside && py < g + 8
    if (!s.on) {
      s.on = true
      s.phi = rest
      s.fa = rand(0, TAU)
    }

    /* the fly: chases the cursor, otherwise loops lazily over the card, out of the jaws' reach */
    const hunting = flies && !reduced
    if (!hunting) s.fon = false
    else if (!s.fon) {
      s.wait -= dt
      if (s.wait <= 0) {
        s.fon = true
        s.fx = left ? w + 6 : -6
        s.fy = rand(8, g - 30)
        s.fvx = s.fvy = 0
      }
    } else {
      s.fa += dt * 0.9
      const tx = lure ? px + Math.cos(s.fa * 4) * 12 : rx + (left ? 1 : -1) * (85 + 40 * z - Math.cos(s.fa) * 50)
      const ty = lure ? py - 6 + Math.sin(s.fa * 5) * 8 : g - 40 + Math.sin(s.fa * 2.3) * 20
      s.fvx += ((tx - s.fx) * 7 - s.fvx * 3 + rand(-260, 260)) * dt
      s.fvy += ((ty - s.fy) * 7 - s.fvy * 3 + rand(-260, 260)) * dt
      s.fx += s.fvx * dt
      s.fy = Math.min(g - 3, s.fy + s.fvy * dt)
    }

    /* the head turns to whichever is nearer, the fly or the cursor */
    const dFly = s.fon ? Math.hypot(s.fx - rx, s.fy - ry) : 1e9
    const dCur = lure ? Math.hypot(px - rx, py - ry) : 1e9
    let aim = rest + (reduced ? 0 : Math.sin(t * 1.1) * 0.14)
    if (Math.min(dFly, dCur) < 240) {
      let a = dFly < dCur ? Math.atan2(s.fy - ry, s.fx - rx) : Math.atan2(py - ry, px - rx)
      if (a > Math.PI / 2) a -= TAU
      aim = clamp(a, -Math.PI - 0.3, 0.3)
    }
    s.phi += (aim - s.phi) * Math.min(1, dt * 8)
    s.shut -= dt
    const open = s.shut <= 0
    s.gape = reduced ? 1 : s.gape + ((open ? 1 : 0) - s.gape) * Math.min(1, dt * (open ? 2.5 : 30))
    s.lunge = Math.max(0, s.lunge - dt * 4)
    s.glad = Math.max(0, s.glad - dt)

    const cos = Math.cos(s.phi)
    const sin = Math.sin(s.phi)
    const hx = rx + cos * (9 + 7 * s.lunge) * z
    const hy = ry + sin * (3 + 7 * s.lunge) * z
    const mx = hx + cos * JAW * 0.6 * z
    const my = hy + sin * JAW * 0.6 * z
    if (s.gape > 0.7 && !reduced) {
      if (s.fon && Math.hypot(s.fx - mx, s.fy - my) < (lure ? 20 : 13) * z) {
        s.fon = false
        s.wait = rand(2.5, 5)
        s.shut = s.glad = 1.5
        s.lunge = 1
        if (onCatch) onCatch(++s.caught)
      } else if (lure && dFly > 70 * z && Math.hypot(px - mx, py - my) < 14 * z) {
        // it only snaps at the cursor when there is no fly at hand
        s.shut = 0.7
        s.lunge = 1
      }
    }

    /* base leaves and stalk */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    ctx.fillStyle = ctx.strokeStyle = stem
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath()
      ctx.ellipse(rx + k * 7 * z, g - 2 * z, 8 * z, 2.6 * z, k * 0.25, 0, TAU)
      ctx.fill()
    }
    const cy = g - STALK * z * 0.6
    ctx.lineWidth = 3 * z
    ctx.beginPath()
    ctx.moveTo(rx, g)
    ctx.quadraticCurveTo(rx, cy, hx, hy)
    ctx.stroke()
    if (s.glad > 0) {
      // the gulp travels down the stalk
      const q = s.glad / 1.5
      const p = 1 - q
      ctx.beginPath()
      ctx.arc(p * p * rx + 2 * q * p * rx + q * q * hx, p * p * g + 2 * q * p * cy + q * q * hy, 3.6 * z * Math.sin(q * Math.PI), 0, TAU)
      ctx.fill()
    }

    /* two jaws hinged at the head; the second is the first mirrored */
    const happy = s.glad > 0 ? 1 : 0
    const gap = 0.05 + s.gape * 0.55 + happy * Math.abs(Math.sin(t * 13)) * 0.12
    const tilt = s.phi + happy * Math.sin(t * 17) * 0.1
    for (let k = -1; k <= 1; k += 2) {
      ctx.save()
      ctx.translate(hx, hy)
      ctx.rotate(tilt + k * gap)
      ctx.scale(z, z * k)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(-2, 0)
      ctx.bezierCurveTo(1, 11, 15, 9.5, JAW, 0)
      ctx.fill()
      ctx.fillStyle = mouth
      ctx.beginPath()
      ctx.moveTo(2, 0)
      ctx.bezierCurveTo(4, 5.5, 13, 5, JAW - 2, 0)
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 1.1
      ctx.beginPath()
      for (let x = 5; x < JAW; x += 3) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x + 1.2, -4.2)
      }
      ctx.stroke()
      ctx.restore()
    }
    ctx.fillStyle = stem
    ctx.beginPath()
    ctx.arc(hx, hy, 3.2 * z, 0, TAU)
    ctx.fill()

    if (s.fon) {
      ctx.fillStyle = fly
      ctx.globalAlpha = 0.5
      for (let k = -1; k <= 1; k += 2) {
        ctx.beginPath()
        ctx.ellipse(s.fx + k * 2.3, s.fy - 1.8, 2.7, 0.8 + Math.abs(Math.sin(t * 60)) * 1.2, k * 0.5, 0, TAU)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(s.fx, s.fy, 1.7, 0, TAU)
      ctx.fill()
    }

    return !reduced
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
