import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface NavbarIcicleRowProps extends AnticProps {
  /** The navbar (or any bar) whose bottom edge the icicles hang from. */
  children: ReactNode
  /** Number of icicles, at most 40. Default one every 15 px or so. */
  count?: number
  /** Length of the longest icicles, in px. Default 44. */
  length?: number
  /** Seconds a snapped icicle takes to grow back to full length. Default 18. */
  grow?: number
  /** How far below the bar the broken pieces shatter, in px: the gap to the next element. Default 96. */
  drop?: number
  /** Ice colour. Default a pale blue; go deeper on light pages. */
  color?: string
  className?: string
  style?: CSSProperties
}

interface Ice {
  x: number
  len: number
  max: number
  wd: number
  lean: number
  /** Width of the blunt end left by a break; it sharpens again as the icicle regrows. */
  tip: number
}

/** A broken-off piece (k 0), a shard of one (k 1) or a meltwater drip (k 2). */
interface Bit {
  k: number
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  len: number
  wd: number
  life: number
}

const MAX_ICE = 40
const MAX_BITS = 160

/**
 * Icicles hang from the bottom edge of whatever you wrap and slowly lengthen,
 * dripping as they grow. Swipe the cursor through them to snap them off: the
 * pieces fall and shatter on the element below, and the stubs grow back.
 */
export function NavbarIcicleRow({
  children,
  count,
  length = 44,
  grow = 18,
  drop = 96,
  color = '#d3eaff',
  className,
  style,
  ...schedule
}: NavbarIcicleRowProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ ice: [] as Ice[], bits: [] as Bit[], w: 0, px: -1e4, py: 0, lo: 6, hi: 6 }).current
  const reach = Math.max(20, drop) + 8

  const bit = (k: number, x: number, y: number, vx: number, vy: number, len: number, wd: number, vr: number) => {
    if (s.bits.length < MAX_BITS) s.bits.push({ k, x, y, vx, vy, rot: k === 1 ? rand(0, TAU) : 0, vr, len, wd, life: 1 })
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 24) return
    const { ice, bits } = s
    const edge = h - reach
    const floor = h - 8

    /* hang a fresh row on the first frame and whenever the bar changes width */
    if (!ice.length || Math.abs(s.w - w) > 1) {
      s.w = w
      ice.length = 0
      // the flat part of the bar's bottom edge: ice hung under rounded corners would float
      const bar = canvas.previousElementSibling
      const css = bar && getComputedStyle(bar)
      s.lo = Math.min(w / 3, 1 + (css ? parseFloat(css.borderBottomLeftRadius) * 0.7 || 0 : 0))
      s.hi = Math.min(w / 3, 1 + (css ? parseFloat(css.borderBottomRightRadius) * 0.7 || 0 : 0))
      const n = clamp(Math.round(count ?? w / 15), 1, MAX_ICE)
      for (let i = 0; i < n; i++) {
        // mostly short ones with the odd long spike
        const max = 8 + Math.max(0, length - 8) * Math.pow(Math.random(), 1.6)
        ice.push({
          x: s.lo + 3 + ((i + rand(0.2, 0.8)) * (w - s.lo - s.hi - 6)) / n,
          max,
          len: reduced ? max : max * rand(0.5, 1),
          wd: clamp(max * 0.2, 3.5, 8) + rand(0, 1.5),
          lean: rand(-1.5, 1.5),
          tip: 0,
        })
      }
    }

    const px = pointer.x
    const py = pointer.y
    const swipe = !reduced && Math.hypot(pointer.vx, pointer.vy) > 90 && Math.abs(px - s.px) < 600
    let moving = false

    for (let i = 0; i < ice.length; i++) {
      const c = ice[i]
      // the cursor passed through this icicle since the last frame: snap it where it was hit
      const crossed = (s.px - c.x) * (px - c.x) <= 0 && px !== s.px
      const at = crossed ? lerp(s.py, py, (c.x - s.px) / (px - s.px)) : py
      if (swipe && at > edge - 1 && at < edge + c.len && (crossed || Math.abs(px - c.x) < c.wd / 2)) {
        const cut = Math.max(2, at - edge)
        const off = c.len - cut
        if (off > 4) {
          const wd = Math.max(c.tip, c.wd * (off / c.len))
          bit(0, c.x + (c.lean * cut) / c.len, edge + cut + off / 2, clamp(pointer.vx * 0.12, -130, 130), 20, off, wd, clamp(pointer.vx * 0.004, -3, 3) + rand(-0.6, 0.6))
          c.len = cut
          c.tip = wd
        }
      }
      if (!reduced && c.len < c.max) {
        c.len = Math.min(c.max, c.len + (c.max / Math.max(1, grow)) * dt)
        c.tip = Math.max(0, c.tip - dt * 1.2)
        moving = true
        // meltwater is what makes it grow
        if (Math.random() < dt * 0.2) bit(2, c.x + c.lean, edge + c.len, 0, 10, 0, 0, 0)
      }
    }
    s.px = px
    s.py = py

    /* paint the row: a rim of ice along the edge and the icicles, as one shape */
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = 0.75
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'rgba(86,150,214,.6)'
    ctx.fillStyle = color
    ctx.globalAlpha = 0.9
    ctx.beginPath()
    ctx.rect(s.lo, edge - 1, w - s.lo - s.hi, 2.5)
    for (let i = 0; i < ice.length; i++) {
      const c = ice[i]
      const y = edge + c.len
      const x = c.x + c.lean
      ctx.moveTo(c.x - c.wd / 2, edge)
      ctx.quadraticCurveTo(c.x - c.wd * 0.24, edge + c.len * 0.45, x - c.tip / 2, y)
      ctx.lineTo(x + c.tip / 2, y)
      ctx.quadraticCurveTo(c.x + c.wd * 0.24, edge + c.len * 0.45, c.x + c.wd / 2, edge)
    }
    ctx.fill()
    ctx.stroke()
    // a glint down the left of each one
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.8
    ctx.beginPath()
    for (let i = 0; i < ice.length; i++) {
      const c = ice[i]
      if (c.len < 7) continue
      ctx.moveTo(c.x - c.wd * 0.16, edge + 2)
      ctx.lineTo(c.x - c.wd * 0.05 + c.lean * 0.5, edge + c.len * 0.55)
    }
    ctx.stroke()

    /* falling pieces, shards and drips */
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]
      b.vy += (b.k === 2 ? 700 : 950) * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.rot += b.vr * dt
      let dead = false
      if (b.k === 1) {
        b.life -= dt * 1.4
        dead = b.life <= 0
        if (b.y > floor && b.vy > 0) {
          b.y = floor
          b.vy *= -0.35
          b.vx *= 0.6
          b.vr *= 0.5
        }
      } else if (b.y + b.len / 2 >= floor) {
        dead = true
        // it shatters where it lands
        if (!b.k) {
          const n = clamp((b.len / 5) | 0, 3, 7)
          for (let j = 0; j < n; j++) {
            bit(1, b.x + Math.sin(b.rot) * b.len * (j / n - 0.5), floor - 1, rand(-110, 110) + b.vx * 0.4, rand(-200, -70), rand(2.5, 5), rand(2, 3.5), rand(-9, 9))
          }
        }
      }
      if (dead) {
        bits[i] = bits[bits.length - 1]
        bits.pop()
        continue
      }
      ctx.globalAlpha = 0.9 * clamp(b.life * 2, 0, 1)
      ctx.beginPath()
      if (b.k === 2) ctx.arc(b.x, b.y, 1.4, 0, TAU)
      else {
        // a tapered sliver, turned by hand to spare a save/restore per piece
        const cs = Math.cos(b.rot)
        const sn = Math.sin(b.rot)
        const l = b.len / 2
        const hw = b.wd / 2
        ctx.moveTo(b.x - hw * cs + l * sn, b.y - hw * sn - l * cs)
        ctx.lineTo(b.x + hw * cs + l * sn, b.y + hw * sn - l * cs)
        ctx.lineTo(b.x - l * sn, b.y + l * cs)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1

    return !reduced && (moving || bits.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[0, 0, reach, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
