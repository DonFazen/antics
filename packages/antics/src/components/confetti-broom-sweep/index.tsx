import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ConfettiBroomSweepProps extends AnticProps {
  /** The element the party happened on. */
  children: ReactNode
  /** Bits of paper lying around. Default 90. */
  count?: number
  /** Paper colours. */
  colors?: string[]
  /** Width of the broom in px. Default 44. */
  broom?: number
  /** Colour of the broom's bristles. */
  bristle?: string
  /** Called once when the last bit is swept off. */
  onClean?: () => void
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  spin: number
  s: number
  /** Which colour, 0 to 1 along the list. */
  c: number
  curl: boolean
  /** Over the edge: seconds spent falling. */
  off: number
}

const PAD = 70
const COLORS = ['#ff4d6d', '#ffd23f', '#2ec4b6', '#6c8cff', '#ff9f1c']

/**
 * The morning after. Last night's confetti lies all over your element and the
 * cursor carries a broom: push the litter over the edge until it is clean.
 */
export function ConfettiBroomSweep({
  children,
  count = 90,
  colors = COLORS,
  broom = 44,
  bristle = '#e0b354',
  onClean,
  className,
  style,
  ...schedule
}: ConfettiBroomSweepProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ bits: [] as Bit[], w: 0, h: 0, count: -1, lean: 0, dir: 0, show: 0, shine: -1 }).current

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const paint = (b: Bit) => colors[Math.floor(b.c * colors.length)]
    const iw = w - PAD * 2
    const ih = h - PAD * 2
    if (iw < 10) return false
    if (s.count !== count) {
      s.count = count
      s.shine = -1
      s.bits = Array.from({ length: count }, (_, i) => ({
        x: PAD + rand(8, iw - 8),
        // most of it has drifted down to the bottom
        y: PAD + 8 + (ih - 16) * (1 - Math.random() ** 1.7),
        vx: 0,
        vy: 0,
        a: rand(0, TAU),
        spin: 0,
        s: rand(3, 5.5),
        c: Math.random(),
        curl: i % 9 === 0,
        off: 0,
      }))
    } else if (w !== s.w || h !== s.h) {
      for (const b of s.bits) {
        b.x = PAD + ((b.x - PAD) * iw) / (s.w - PAD * 2)
        b.y = PAD + ((b.y - PAD) * ih) / (s.h - PAD * 2)
      }
    }
    s.w = w
    s.h = h

    const near = p.x > PAD - 30 && p.x < w - PAD + 30 && p.y > PAD - 30 && p.y < h - PAD + 30
    const speed = Math.hypot(p.vx, p.vy)
    const left = s.bits.length
    let busy = false

    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      if (!b.off) {
        const dx = b.x - p.x
        const dy = b.y - p.y
        const d = Math.hypot(dx, dy)
        if (near && d < broom * 0.62) {
          if (reduced) {
            s.bits.splice(i, 1)
            continue
          }
          if (speed > 12) {
            // carried along in front of the bristles, spreading a little
            const v = Math.min(speed * 1.12, 1100)
            b.vx = (p.vx / speed) * v + dx * 2 + rand(-30, 30)
            b.vy = (p.vy / speed) * v + dy * 2 + rand(-30, 30)
            b.spin = rand(-12, 12)
          }
        }
        const f = Math.exp(-6.5 * dt)
        b.vx *= f
        b.vy *= f
        b.spin *= f
        if (Math.abs(b.vx) + Math.abs(b.vy) > 3) busy = true
        else b.vx = b.vy = 0
        if (b.x < PAD || b.x > w - PAD || b.y < PAD || b.y > h - PAD) {
          b.off = 0.001
          b.vx = clamp(b.vx, -150, 150)
          b.vy = Math.min(b.vy, 60)
        }
      } else {
        busy = true
        b.off += dt
        b.vy += 620 * dt
        b.spin = 6
        if (b.off > 0.8) {
          s.bits.splice(i, 1)
          continue
        }
      }
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.spin * dt
      ctx.save()
      ctx.globalAlpha = 1 - b.off / 0.8
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      if (b.curl) {
        ctx.strokeStyle = paint(b)
        ctx.lineWidth = 3
        ctx.beginPath()
        for (let k = -18; k <= 18; k += 3) ctx.lineTo(k, Math.sin(k * 0.42) * 4.5)
        ctx.stroke()
      } else {
        ctx.fillStyle = paint(b)
        ctx.fillRect(-b.s, -b.s * 0.65, b.s * 2, b.s * 1.3)
      }
      ctx.restore()
    }

    if (left && !s.bits.length) {
      if (!reduced) s.shine = 0
      onClean?.()
    }

    // spotless: one gleam across
    if (s.shine >= 0) {
      s.shine += dt / 0.8
      busy = true
      const x = PAD + (iw + 120) * s.shine - 60
      ctx.save()
      ctx.beginPath()
      ctx.rect(PAD, PAD, iw, ih)
      ctx.clip()
      const g = ctx.createLinearGradient(x - 45, 0, x + 45, 30)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, 'rgba(255,255,255,.5)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(PAD, PAD, iw, ih)
      ctx.restore()
      if (s.shine > 1) s.shine = -1
    }

    // the broom appears near the mess and goes away with it
    const want = near && (s.bits.length > 0 || s.shine >= 0) ? 1 : 0
    s.show = reduced ? want : clamp(s.show + (want ? dt : -dt) * 7, 0, 1)
    if (s.show) {
      if (speed > 40) {
        // the bristles face the way you push
        const turn = Math.atan2(p.vy, p.vx) - s.dir
        s.dir += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt))
      }
      s.lean += (clamp(speed / 900, 0, 1) - s.lean) * (1 - Math.exp(-14 * dt))
      drawBroom(ctx, p.x, p.y, s.dir, s.lean, broom, bristle, s.show)
    }
    return !reduced && (busy || (s.show > 0 && s.show < 1) || (s.show > 0 && (speed > 1 || s.lean > 0.01)))
  }

  const { ref } = useAnticCanvas(draw, enabled)
  return (
    <AnticHost canvasRef={ref} bleed={PAD} className={className} style={{ display: 'inline-block', touchAction: enabled ? 'pan-y' : undefined, ...style }}>
      {children}
    </AnticHost>
  )
}

/** A push broom seen from above: head across the direction of travel, handle trailing behind. */
function drawBroom(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, lean: number, width: number, color: string, alpha: number) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.rotate(dir)
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#a8794c'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-6, 0)
  ctx.lineTo(-54, 0)
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 2.4
  ctx.beginPath()
  for (let k = -width / 2 + 2; k <= width / 2 - 2; k += 3) {
    ctx.moveTo(-3, k)
    ctx.lineTo(10 - lean * 7, k * 1.08 + Math.sin(k * 5) * 1.5)
  }
  ctx.stroke()
  ctx.fillStyle = '#7d5532'
  ctx.beginPath()
  ctx.roundRect(-9, -width / 2, 9, width, 3)
  ctx.fill()
  ctx.restore()
}
