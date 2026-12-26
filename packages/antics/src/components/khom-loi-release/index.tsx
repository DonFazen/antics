import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface KhomLoiReleaseProps extends AnticProps {
  /** The button (or other element) the lantern is filled on. */
  children: ReactNode
  /** Paper colour at the edges. Default deep orange. */
  color?: string
  /** Colour of the light inside. Default warm amber. */
  glow?: string
  /** Seconds of holding to fill a lantern. Default 1.3. */
  fillTime?: number
  /** Scale of the lanterns, up to 2. Default 1. */
  size?: number
  /** Change this value to release a full lantern from code. */
  trigger?: unknown
  /** Called each time a lantern lifts off. */
  onRelease?: () => void
  className?: string
  style?: CSSProperties
}

interface Lantern {
  x: number
  y: number
  vx: number
  vy: number
  /** Fullness at release, 0 to 1. */
  f: number
  ph: number
}

const TOP = 230 // canvas reach above the element
const SIDE = 70
const MAX_LANTERNS = 8
const REST = 0.2 // fullness of the limp lantern waiting on the button
const READY = 0.6 // fullness needed to fly
const OVER = 1.3 // hold this long and it tugs free by itself

/**
 * A paper sky lantern waits on top of whatever you wrap. Press and hold the
 * element to fill it with warm air, let go and it rises, drifting and
 * dodging the cursor, then fades out high above.
 */
export function KhomLoiRelease({
  children,
  color = '#e8662a',
  glow = '#ffc35a',
  fillTime = 1.3,
  size = 1,
  trigger,
  onRelease,
  className,
  style,
  ...schedule
}: KhomLoiReleaseProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    fly: [] as Lantern[],
    fill: REST,
    hold: false,
    key: false,
    was: false,
    /** A press seen by the element itself, for taps shorter than a frame. */
    tap: false,
    wasDown: false,
    seeded: false,
    /** Cursor position last frame, so a fast swipe cannot jump over a lantern. */
    qx: -1e4,
    qy: 0,
    pending: false,
    last: trigger,
    grad: null as CanvasGradient | null,
    gradKey: '',
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const bw = w - SIDE * 2
    if (bw <= 0) return
    const cx = SIDE + bw / 2
    const px = pointer.x
    const py = pointer.y
    const mx = s.qx < -1e3 ? 0 : px - s.qx
    const my = s.qx < -1e3 ? 0 : py - s.qy
    s.qx = px
    s.qy = py
    ctx.clearRect(0, 0, w, h)
    if (s.gradKey !== color + glow) {
      // one gradient in lantern units, reused for every lantern through the transform
      s.gradKey = color + glow
      s.grad = ctx.createRadialGradient(0, -0.12, 0.03, 0, -0.35, 1.05)
      s.grad.addColorStop(0, '#fffbe0')
      s.grad.addColorStop(0.3, glow)
      s.grad.addColorStop(1, color)
    }

    const lantern = (x: number, y: number, f: number, alpha: number, tilt: number) => {
      const k = f * f * (3 - 2 * f)
      const z = clamp(size, 0.3, 2)
      const hw = (9 + 13 * k) * z
      const H = (13 + 33 * k) * z
      ctx.fillStyle = glow
      for (let i = 0; i < 3; i++) {
        // each ring of the glow fades before it would be cut off by the canvas edge
        const r = H * (0.8 + i * 0.35)
        ctx.globalAlpha = alpha * k * 0.07 * clamp((Math.min(y - H * 0.5, x, w - x) - r) / 24, 0, 1)
        ctx.beginPath()
        ctx.arc(x, y - H * 0.5, r, 0, TAU)
        ctx.fill()
      }
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tilt)
      ctx.globalAlpha = alpha * (0.8 + 0.2 * k)
      ctx.save()
      ctx.scale(hw, H)
      ctx.beginPath()
      ctx.moveTo(-0.5, 0)
      ctx.bezierCurveTo(-1.15, -0.3, -1.05, -0.95, -0.5, -1)
      ctx.quadraticCurveTo(0, -1.07, 0.5, -1)
      ctx.bezierCurveTo(1.05, -0.95, 1.15, -0.3, 0.5, 0)
      ctx.fillStyle = s.grad!
      ctx.fill()
      ctx.restore()
      ctx.strokeStyle = 'rgba(96,40,8,.6)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.ellipse(0, 0, hw * 0.5, 1.8, 0, 0, TAU)
      ctx.stroke()
      ctx.fillStyle = '#fff6c8'
      ctx.beginPath()
      ctx.arc(0, -2.5, 1 + k, 0, TAU)
      ctx.fill()
      ctx.restore()
      ctx.globalAlpha = 1
    }
    const release = (f: number) => {
      if (s.fly.length >= MAX_LANTERNS) s.fly.shift()
      s.fly.push({ x: cx, y: TOP - 3, vx: rand(-10, 10), vy: -18, f: Math.min(f, 1), ph: rand(0, TAU) })
      s.fill = 0
      onRelease?.()
    }

    if (pointer.down && !s.wasDown) s.hold = px >= SIDE && px <= SIDE + bw && py >= TOP && py <= h
    if (!pointer.down) s.hold = false
    s.wasDown = pointer.down
    const holding = s.hold || s.key
    const started = s.tap
    s.tap = false
    const let_go = !holding && s.was
    s.was = holding
    const fire = s.pending
    s.pending = false

    if (reduced) {
      // No filling or drifting: each press hangs one more lit lantern in the air, five at most.
      const n = s.fly.length
      if (!s.seeded || started || fire) {
        if (n >= 5) s.fly.length = 0
        else {
          s.fly.push({ x: cx + ((n * 37) % 90) - 45, y: TOP - 62 - n * 30, vx: 0, vy: 0, f: 1, ph: 0 })
          if (s.seeded) onRelease?.()
        }
      }
      s.seeded = true
      for (const l of s.fly) lantern(l.x, l.y, 1, 1, 0)
      lantern(cx, TOP, REST, 1, 0)
      return false
    }
    if (!s.seeded) {
      // one already on its way up, so the preview is alive before any press
      s.seeded = true
      s.fly.push({ x: cx + 30, y: TOP * 0.62, vx: 6, vy: -40, f: 0.9, ph: 1 })
    }

    if (fire) release(1)
    if (holding) {
      s.fill += dt / fillTime
      if (s.fill >= OVER) release(1)
    } else {
      if (let_go && s.fill >= READY) release(s.fill)
      s.fill += (REST - s.fill) * Math.min(1, dt * 5)
    }

    /* lanterns in the air: rise, sway, slow near the top, shy away from the cursor */
    for (let i = s.fly.length - 1; i >= 0; i--) {
      const l = s.fly[i]
      // measured from the closest point the cursor passed since the last frame
      const back = clamp(((px - l.x) * mx + (py - l.y + 24) * my) / (mx * mx + my * my || 1), 0, 1)
      const dx = l.x - px + mx * back
      const dy = l.y - 24 - py + my * back
      const d = Math.hypot(dx, dy)
      if (d < 48) {
        const k = ((1 - d / 48) * 520 * dt) / (d || 1)
        l.vx += dx * k + pointer.vx * 0.04 * (1 - d / 48)
        l.vy += dy * k
      }
      l.vy += (-(24 + 28 * l.f) * clamp(l.y / 100, 0.3, 1) - l.vy) * 1.6 * dt
      l.vx += Math.sin(t * 0.7 + l.ph) * 10 * dt
      l.vx *= 1 - 0.9 * dt
      l.x += l.vx * dt
      l.y += l.vy * dt
      const alpha = clamp((l.y - 50) / 45, 0, 1) * clamp(Math.min(l.x, w - l.x) / 24, 0, 1)
      if (alpha <= 0) {
        s.fly.splice(i, 1)
        continue
      }
      lantern(l.x, l.y, l.f, alpha, clamp(l.vx * 0.006, -0.3, 0.3))
    }

    /* the one on the button: limp at rest, taut and tugging once it could fly */
    const f = Math.min(s.fill, 1)
    const ready = holding && s.fill >= READY
    lantern(
      cx + (s.fill > 1 ? Math.sin(t * 34) * (s.fill - 1) * 5 : 0),
      TOP - (ready ? 3 + Math.sin(t * 6) * 1.5 : 0),
      f,
      Math.min(1, s.fill / 0.12),
      ready ? Math.sin(t * 4) * 0.05 : 0,
    )

    return holding || s.fly.length > 0 || Math.abs(s.fill - REST) > 0.004
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Release one when `trigger` changes (not on mount).
  useEffect(() => {
    if (s.last === trigger) return
    s.last = trigger
    s.pending = true
    wake()
  }, [trigger])

  // Holding Space or Enter on the focused element fills the lantern too.
  useEffect(() => {
    const el = host.current
    if (!enabled || !el) return
    const key = (e: KeyboardEvent | FocusEvent) => {
      if ('key' in e && e.key !== ' ' && e.key !== 'Enter') return
      if (e.type === 'keydown' && !s.key) s.tap = true
      s.key = e.type === 'keydown'
      wake()
    }
    const tap = () => {
      s.tap = true
      wake()
    }
    el.addEventListener('pointerdown', tap)
    el.addEventListener('keydown', key)
    el.addEventListener('keyup', key)
    el.addEventListener('focusout', key)
    return () => {
      el.removeEventListener('pointerdown', tap)
      el.removeEventListener('keydown', key)
      el.removeEventListener('keyup', key)
      el.removeEventListener('focusout', key)
      s.key = false
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
