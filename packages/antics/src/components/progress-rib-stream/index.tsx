import { useEffect, useRef, type CSSProperties } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ProgressRibStreamProps extends AnticProps {
  /** Real progress, 0 to 1. At 1 the ribs and boats clear at once. */
  value: number
  /** Bar height in px. Default 14. */
  height?: number
  /** Fill colour. */
  color?: string
  /** Colour of the empty track. */
  trackColor?: string
  /** Colour of the ribs drawn over the fill. */
  ribColor?: string
  /** Paper boat colour. */
  boatColor?: string
  /** How fast the ribs drift backwards, in px per second. Default 40. */
  speed?: number
  /** Most boats afloat at once. Default 6. */
  maxBoats?: number
  /** Accessible name. Default "Progress". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Boat {
  x: number
  vx: number
  /** Offset above the resting line (negative while dropping in). */
  dy: number
  vy: number
  /** How deep it sits: 0 on dry track, 1 afloat. */
  sub: number
  phase: number
  wet: boolean
  /** 0 while sailing, then 0..1 as it sinks away. */
  out: number
}
interface Drop {
  x: number
  y: number
  vx: number
  vy: number
}

const TOP = 46 // canvas reach above the bar, for boats dropping in
const SIDE = 14
const BOTTOM = 8
const KEEL = 12 // a boat's centre stays this far from the bar ends
const MAX_DROPS = 24

/**
 * A progress bar whose ribs drift backwards, which makes it feel faster, and
 * double as a current: click the bar to drop a paper boat and watch it get
 * carried along. Boats left on the empty track wait for the fill to reach them.
 */
export function ProgressRibStream({
  value,
  height = 14,
  color = '#4f8cff',
  trackColor = 'rgba(128,140,165,.25)',
  ribColor = 'rgba(255,255,255,.26)',
  boatColor = '#f6f3ea',
  speed = 40,
  maxBoats = 6,
  label = 'Progress',
  className,
  style,
  ...schedule
}: ProgressRibStreamProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const s = useRef({ boats: [] as Boat[], drops: [] as Drop[], shown: -1, off: 0, wasDown: false, px: -1e4, py: 0 }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const bw = w - SIDE * 2
    const bh = h - TOP - BOTTOM
    ctx.clearRect(0, 0, w, h)
    if (bh <= 0 || bw <= bh) return false
    const full = v >= 1
    // Follow the real value closely; never lag behind completion or a reset.
    s.shown = full || reduced || s.shown < 0 || v < s.shown ? v : s.shown + (v - s.shown) * Math.min(1, dt * 14)
    const fw = s.shown * bw
    const edge = SIDE + fw
    const px = pointer.x
    const py = pointer.y

    if (full) {
      s.boats.length = 0
      s.drops.length = 0
    } else if (pointer.down && !s.wasDown && px >= SIDE && px <= SIDE + bw && py >= TOP - 8 && py <= TOP + bh + 8) {
      let afloat = 0
      for (const b of s.boats) if (!b.out) afloat++
      if (afloat >= maxBoats) {
        if (reduced) s.boats.shift()
        else for (const b of s.boats) if (!b.out) { b.out = 0.01; break } // prettier-ignore
      }
      const x = clamp(px, SIDE + KEEL, SIDE + bw - KEEL)
      s.boats.push({ x, vx: 0, dy: reduced ? 0 : -34, vy: 0, sub: 0, phase: rand(0, TAU), wet: reduced, out: 0 })
    }
    s.wasDown = pointer.down

    // The pointer's path since the last frame: a fast sweep must not jump past a boat.
    const lx = s.px > -1e3 ? s.px : px
    const ly = s.px > -1e3 ? s.py : py
    s.px = px
    s.py = py
    // boats nudge each other aside instead of sitting on top of one another
    for (let i = 0; i < s.boats.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = s.boats[j]
        const b = s.boats[i]
        const d = b.x - a.x
        if (reduced || a.out || b.out || !a.wet || !b.wet || Math.abs(d) >= 23) continue
        const push = (d < 0 ? -1 : 1) * Math.min(23 - Math.abs(d), 90 * dt) * 0.5
        a.x = Math.max(SIDE + KEEL, a.x - push)
        b.x = Math.min(SIDE + bw - KEEL, b.x + push)
      }
    }

    /* boats: drawn first so the fill hides the part under water */
    for (let i = s.boats.length - 1; i >= 0; i--) {
      const b = s.boats[i]
      const afloat = b.x < edge - 4
      if (!reduced) {
        b.vy += (-180 * b.dy - 16 * b.vy) * dt
        b.dy += b.vy * dt
        if (!b.wet && b.dy >= 0) {
          b.wet = true
          if (afloat) {
            for (let k = 0; k < 5 && s.drops.length < MAX_DROPS; k++) {
              s.drops.push({ x: b.x + rand(-8, 8), y: TOP, vx: rand(-55, 55), vy: rand(-120, -55) })
            }
          }
        }
        if (b.wet) {
          // a pointer sweeping past blows the boat along
          const swept = Math.min(Math.max(px, lx), b.x + 24) - Math.max(Math.min(px, lx), b.x - 24)
          const at = px === lx ? py : lerp(ly, py, clamp((b.x - lx) / (px - lx), 0, 1))
          if (swept > 0 && Math.abs(at - TOP + 6) < 24) b.vx += Math.sign(px - lx) * swept * 5
          b.vx += ((afloat ? -speed : 0) - b.vx) * Math.min(1, dt * (afloat ? 2.5 : 12))
          b.x += b.vx * dt
          b.sub += ((afloat ? 1 : 0) - b.sub) * Math.min(1, dt * 8)
          if (b.x > SIDE + bw - KEEL) {
            b.x = SIDE + bw - KEEL
            b.vx = 0
          }
          if (b.x <= SIDE + KEEL) {
            b.x = SIDE + KEEL
            b.vx = 0
            if (afloat && !b.out) b.out = 0.01 // reached the start: slip under
          }
        }
        if (b.out) {
          b.out += dt * 3
          if (b.out >= 1) {
            s.boats.splice(i, 1)
            continue
          }
        }
      }
      if (reduced) b.sub = +afloat
      const live = reduced ? 0 : b.sub
      const lean = clamp((b.vx + (afloat ? speed : 0)) * 0.002, -0.3, 0.3)
      ctx.globalAlpha = clamp((b.dy + 34) / 12, 0, 1) * (1 - b.out)
      drawBoat(
        ctx,
        b.x,
        TOP + b.sub * 2.5 + b.dy + live * Math.sin(t * 3 + b.phase) * 1.1 + b.out * 9,
        live * Math.sin(t * 2.3 + b.phase) * 0.09 + (reduced ? 0 : lean),
        boatColor,
      )
    }
    ctx.globalAlpha = 1

    /* fill and ribs */
    if (fw > 0.5) {
      ctx.save()
      pill(ctx, SIDE, TOP, bw, bh)
      ctx.clip()
      const pw = Math.max(fw, bh)
      pill(ctx, edge - pw, TOP, pw, bh)
      ctx.fillStyle = color
      ctx.fill()
      if (!full) {
        ctx.clip()
        const period = bh * 1.7
        const rib = period * 0.45
        const slant = bh * 0.7
        if (!reduced) s.off = (s.off + speed * dt) % period
        ctx.beginPath()
        for (let x = SIDE - slant - s.off; x < edge; x += period) {
          ctx.moveTo(x, TOP + bh)
          ctx.lineTo(x + rib, TOP + bh)
          ctx.lineTo(x + rib + slant, TOP)
          ctx.lineTo(x + slant, TOP)
          ctx.closePath()
        }
        ctx.fillStyle = ribColor
        ctx.fill()
      }
      ctx.restore()
    }

    /* splash */
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const d = s.drops[i]
      d.vy += 520 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (d.y > TOP + 2) {
        s.drops[i] = s.drops[s.drops.length - 1]
        s.drops.pop()
        continue
      }
      ctx.moveTo(d.x + 1.4, d.y)
      ctx.arc(d.x, d.y, 1.4, 0, TAU)
    }
    ctx.fill()

    return !full && !reduced && (fw > 0.5 || s.boats.length > 0 || s.drops.length > 0 || Math.abs(v - s.shown) > 1e-4)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => wake(), [v])

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={className}
      style={style}
    >
      <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BOTTOM, SIDE]}>
        <div
          style={{
            height,
            borderRadius: height / 2,
            background: trackColor,
            overflow: 'hidden',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            cursor: enabled && v < 1 ? 'pointer' : undefined,
          }}
        >
          {/* The plain fill. The canvas paints over it (with ribs) while the antic is on. */}
          <div style={{ width: `${v * 100}%`, height: '100%', borderRadius: height / 2, background: color, opacity: enabled ? 0 : 1 }} />
        </div>
      </AnticHost>
    </div>
  )
}

/** A horizontal capsule path. Needs `w >= h`. */
function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2
  ctx.beginPath()
  ctx.arc(x + r, y + r, r, TAU / 4, TAU * 0.75)
  ctx.arc(x + w - r, y + r, r, -TAU / 4, TAU / 4)
  ctx.closePath()
}

/** A folded paper boat, about 22 px wide, with its keel at (x, y). */
function drawBoat(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.fillStyle = color
  ctx.strokeStyle = 'rgba(30,40,60,.45)'
  ctx.lineWidth = 1
  ctx.lineJoin = 'round'
  ctx.beginPath() // sail
  ctx.moveTo(-4.5, -5)
  ctx.lineTo(0, -14)
  ctx.lineTo(4.5, -5)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.beginPath() // hull
  ctx.moveTo(-11, -8)
  ctx.lineTo(-4.5, -5)
  ctx.lineTo(4.5, -5)
  ctx.lineTo(11, -8)
  ctx.lineTo(6, 0)
  ctx.lineTo(-6, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.beginPath() // centre fold
  ctx.moveTo(0, -14)
  ctx.lineTo(0, -5)
  ctx.stroke()
  ctx.restore()
}
