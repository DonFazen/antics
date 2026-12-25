import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface UploadMarbleJarProps extends AnticProps {
  /** Real progress, 0 to 1. Each marble is one equal share of it; at 1 the jar is replaced by `children`. */
  value: number
  /** What to show once `value` reaches 1, for example the finished file row. */
  children?: ReactNode
  /** Jar width in px. The jar is 1.2 times as tall. Default 96. */
  size?: number
  /** Marbles in a full jar, 4 to 40. Default 20. */
  capacity?: number
  /** Marble colours, used in turn. */
  colors?: readonly string[]
  /** Colour of the glass outline. */
  glassColor?: string
  /** Accessible name. Default "Uploading". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Marble {
  x: number
  y: number
  /** Position one step ago: the difference is its velocity. */
  px: number
  py: number
  hue: number
}

const COLORS = ['#6ea8fe', '#ffb454', '#ff7a90', '#7fe0c3', '#c79bff']
const PAD_X = 18 // canvas reach beside the jar, for shaking it
const PAD_TOP = 44 // and above it, for marbles dropping in
const PAD_BOTTOM = 14
const WALL = 4
const STEP = 1 / 120 // fixed physics step, s
const GRAVITY = 1500
const SHAKE_X = 14
const SHAKE_Y = 9

/**
 * An upload shown as a glass jar: every chunk that arrives drops in as a
 * marble, and the jar is sized so the whole file fills it. Drag the jar to
 * shake the marbles about. At 100% it is replaced by your finished-file row.
 */
export function UploadMarbleJar({
  value,
  children,
  size = 96,
  capacity = 20,
  colors = COLORS,
  glassColor = 'rgba(190,205,230,.7)',
  label = 'Uploading',
  className,
  style,
  ...schedule
}: UploadMarbleJarProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const cap = clamp(Math.round(capacity), 4, 40)
  const jw = size
  const jh = Math.round(size * 1.2)
  // Marble radius: `cap` of them, loosely packed, fill the jar to about 85%.
  const r = Math.sqrt(((jw - WALL * 2) * (jh - WALL) * 0.85 * 0.72) / (cap * Math.PI))
  const host = useRef<HTMLSpanElement | null>(null)
  const s = useRef({
    marbles: [] as Marble[],
    ox: 0, // jar offset from rest, and its velocity
    oy: 0,
    vx: 0,
    vy: 0,
    held: false,
    gx: NaN, // where on the jar it was grabbed
    gy: 0,
    acc: 0,
    next: 0, // seconds until the next marble may drop
    calm: 0, // seconds the marbles have lain still
    awake: 0, // seconds since the last drop, shake or key
    serial: 0,
  }).current

  /** One fixed step of marbles and jar. `dx`, `dy`: how far the jar moved this step. */
  const step = (dx: number, dy: number) => {
    const list = s.marbles
    const lo = WALL + r
    const hi = jw - WALL - r
    const floor = jh - WALL - r
    for (const m of list) {
      const mx = (m.x - m.px) * 0.996
      const my = (m.y - m.py) * 0.996
      // marbles stay where they are in the room while the jar moves around them
      m.px = m.x - dx
      m.py = m.y - dy
      m.x = m.px + mx
      m.y = m.py + my + GRAVITY * STEP * STEP
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i]
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j]
          const ex = b.x - a.x
          const ey = b.y - a.y
          const d2 = ex * ex + ey * ey
          if (d2 >= 4 * r * r) continue
          const d = Math.sqrt(d2) || 0.01
          const push = (r - d / 2) / d
          a.x -= ex * push
          a.y -= ey * push
          b.x += ex * push
          b.y += ey * push
        }
        // glass: lose most of the speed into it, keep a little bounce
        if (a.x < lo || a.x > hi) {
          const wall = a.x < lo ? lo : hi
          const speed = a.x - a.px
          a.x = wall
          if (Math.abs(speed) > 0.3) a.px = wall + speed * 0.35
        }
        if (a.y > floor) {
          const speed = a.y - a.py
          a.y = floor
          if (speed > 0.3) a.py = floor + speed * 0.35
        }
        // the top of the canvas, wherever the jar is right now
        if (a.y < r - PAD_TOP - s.oy) a.y = r - PAD_TOP - s.oy
      }
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const list = s.marbles
    const want = Math.min(cap - 1, Math.floor(v * cap + 1e-6))
    if (list.length > want) list.length = want // progress went back: a new upload
    if (s.held && !pointer.down) {
      s.held = false
      if (host.current) host.current.style.cursor = 'grab'
    }
    if (s.held && s.gx !== s.gx) {
      s.gx = pointer.x - s.ox
      s.gy = pointer.y - s.oy
    }

    s.acc = Math.min(s.acc + dt, 0.05)
    s.next -= dt
    let steps = 0
    // Under reduced motion new marbles are settled out of sight, in one go.
    while (reduced ? list.length < want || steps % 240 : s.acc >= STEP) {
      if (!reduced) s.acc -= STEP
      steps++
      if (list.length < want && (reduced || s.next <= 0)) {
        const x = rand(WALL + r, jw - WALL - r)
        const y = reduced ? r - PAD_TOP : r - PAD_TOP - s.oy
        list.push({ x, y, px: x + rand(-0.4, 0.4), py: y - 1.5, hue: s.serial++ })
        s.next = 0.07
      }
      let dx = 0
      let dy = 0
      if (!reduced) {
        const px = s.ox
        const py = s.oy
        if (s.held) {
          // the jar follows the hand, as far as its little leash allows
          s.vx = (clamp(pointer.x - s.gx, -SHAKE_X, SHAKE_X) - s.ox) * 0.3
          s.vy = (clamp(pointer.y - s.gy, -SHAKE_Y, SHAKE_Y) - s.oy) * 0.3
          s.ox += s.vx
          s.oy += s.vy
          s.vx /= STEP
          s.vy /= STEP
        } else {
          s.vx += (-620 * s.ox - 17 * s.vx) * STEP
          s.vy += (-620 * s.oy - 17 * s.vy) * STEP
          s.ox = clamp(s.ox + s.vx * STEP, -SHAKE_X, SHAKE_X)
          s.oy = clamp(s.oy + s.vy * STEP, -SHAKE_Y, SHAKE_Y)
        }
        dx = s.ox - px
        dy = s.oy - py
      }
      step(dx, dy)
      if (steps > 2000) break
    }
    // Sleep once the marbles have lain still for a moment.
    const busy = s.held || list.length < want
    let motion = Math.abs(s.ox) + Math.abs(s.oy) + (Math.abs(s.vx) + Math.abs(s.vy)) * 0.01
    for (const m of list) motion += Math.abs(m.x - m.px) + Math.abs(m.y - m.py)
    s.awake = busy ? 0 : s.awake + dt
    s.calm = busy || motion > 0.08 * (list.length + 1) ? 0 : s.calm + dt

    /* paint */
    const x0 = PAD_X + (reduced ? 0 : s.ox)
    const y0 = PAD_TOP + (reduced ? 0 : s.oy)
    const c = Math.min(r + WALL, jw / 3)
    ctx.clearRect(0, 0, w, h)
    const glass = () => {
      ctx.beginPath()
      ctx.moveTo(x0 + 1.5, y0 + 3)
      ctx.arcTo(x0 + 1.5, y0 + jh - 1.5, x0 + jw - 1.5, y0 + jh - 1.5, c)
      ctx.arcTo(x0 + jw - 1.5, y0 + jh - 1.5, x0 + jw - 1.5, y0 + 3, c)
      ctx.lineTo(x0 + jw - 1.5, y0 + 3)
    }
    glass()
    ctx.fillStyle = 'rgba(160,180,215,.09)'
    ctx.fill()
    for (const m of list) {
      const x = x0 + m.x
      const y = y0 + m.y
      ctx.fillStyle = colors[m.hue % colors.length] || COLORS[0]
      ctx.beginPath()
      ctx.arc(x, y, r - 0.4, 0, TAU)
      ctx.fill()
      ctx.strokeStyle = 'rgba(10,16,30,.2)' // shade along the lower right
      ctx.lineWidth = r * 0.26
      ctx.beginPath()
      ctx.arc(x, y, r * 0.7, 0.15, 1.9)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.6)' // glint
      ctx.beginPath()
      ctx.arc(x - r * 0.36, y - r * 0.38, r * 0.24, 0, TAU)
      ctx.fill()
    }
    ctx.lineCap = 'round'
    ctx.strokeStyle = glassColor
    ctx.lineWidth = 3
    glass()
    ctx.stroke()
    ctx.lineWidth = 5 // the lip
    ctx.beginPath()
    ctx.moveTo(x0 - 1, y0 + 3)
    ctx.lineTo(x0 + 4, y0 + 3)
    ctx.moveTo(x0 + jw - 4, y0 + 3)
    ctx.lineTo(x0 + jw + 1, y0 + 3)
    ctx.stroke()
    ctx.globalAlpha = 0.3 // a streak of light down the glass
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x0 + 10, y0 + 16)
    ctx.lineTo(x0 + 10, y0 + jh * 0.5)
    ctx.stroke()
    ctx.globalAlpha = 1

    return !reduced && (busy || (s.calm < 0.4 && s.awake < 8))
  }

  const full = v >= 1
  const { ref, wake } = useAnticCanvas(draw, !full)
  useEffect(() => {
    s.calm = s.awake = 0
    wake()
  }, [v])

  if (full) return <>{children}</>

  const onPointerDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!enabled || e.button) return
    e.preventDefault() // no text selection or scrolling while shaking the jar
    s.held = true
    s.gx = NaN
    s.calm = s.awake = 0
    e.currentTarget.style.cursor = 'grabbing'
    wake()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const x = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const y = e.key === 'ArrowUp' || e.key === ' ' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!enabled || (!x && !y)) return
    e.preventDefault()
    s.vx += x * 330
    s.vy += y * 260
    s.calm = s.awake = 0
    wake()
  }

  return (
    <span
      ref={host}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      tabIndex={enabled ? 0 : undefined}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={className}
      data-antic=""
      style={{
        position: 'relative',
        display: 'inline-block',
        width: jw,
        height: jh,
        verticalAlign: 'middle',
        cursor: enabled ? 'grab' : undefined,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        ...style,
      }}
    >
      <canvas
        ref={ref}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -PAD_TOP,
          left: -PAD_X,
          width: `calc(100% + ${PAD_X * 2}px)`,
          height: `calc(100% + ${PAD_TOP + PAD_BOTTOM}px)`,
          pointerEvents: 'none',
        }}
      />
    </span>
  )
}
