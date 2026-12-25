import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ConfettiLandsOnUiProps extends AnticProps {
  /** The UI the confetti plays on. Its top edge is always a landing surface. */
  children: ReactNode
  /** Fires one burst each time this value changes (not on mount). */
  trigger?: number | string
  /** CSS selector, inside the wrapper, of the element the burst leaves from. Default: the wrapper's centre. */
  origin?: string
  /** CSS selector, inside the wrapper, of extra elements whose top edges catch confetti. */
  surfaces?: string
  /** How big the win is: 14, 34 or 64 pieces. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Paper colours. */
  colors?: string[]
  className?: string
  style?: CSSProperties
}

interface Ledge {
  el: Element
  x0: number
  x1: number
  y: number
}
interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  /** Spin in the plane, and its speed. */
  r: number
  vr: number
  /** Tumble (the flip that shows front and back), and its speed. */
  a: number
  va: number
  w: number
  h: number
  color: string
  dot: boolean
  /** 0 flying, 1 settling on a ledge, 2 resting, 3 swept off (falls past everything). */
  m: number
  on: Ledge | null
  /** Resting spin and tumble. */
  tr: number
  ta: number
}

const TOP = 140 // canvas reach above the wrapper
const SIDE = 90 // to each side
const DROP = 70 // and below, where missed pieces fade out
const MAX_PIECES = 160
const MAX_LEDGES = 12
const GRAVITY = 520
const COUNT = { low: 14, medium: 34, high: 64 }
const POWER = { low: 450, medium: 560, high: 640 }
const COLORS = ['#ff5d73', '#ffb020', '#ffd95a', '#2ed3a1', '#4aa8ff', '#b388ff']

/** Half the height a piece takes up when it lies on an edge. */
const reach = (p: Piece) => (Math.abs(Math.sin(p.r)) * p.w + Math.abs(Math.cos(p.r) * Math.cos(p.a)) * p.h) / 2

/**
 * A burst of paper confetti that flutters down and comes to rest on the top
 * edges of real elements, where it stays until the cursor sweeps it off.
 */
export function ConfettiLandsOnUi({
  children,
  trigger,
  origin,
  surfaces,
  intensity = 'medium',
  colors = COLORS,
  className,
  style,
  ...schedule
}: ConfettiLandsOnUiProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const seen = useRef(trigger)
  const s = useRef({
    pieces: [] as Piece[],
    ledges: [] as Ledge[],
    queue: 0,
    next: 0,
    w: 0,
    h: 0,
    /** Where the cursor was on the last frame, so a fast sweep is tested along its whole path. */
    px: -1e4,
    py: 0,
    down: false,
  }).current

  /** Find the landing edges, in canvas coordinates, and carry resting pieces along if they moved. */
  const measure = (canvas: HTMLCanvasElement) => {
    const host = hostRef.current
    if (!host) return
    const c = canvas.getBoundingClientRect()
    const extra = surfaces ? host.querySelectorAll(surfaces) : []
    const next: Ledge[] = []
    for (let i = -1; i < extra.length && next.length < MAX_LEDGES; i++) {
      const el = i < 0 ? host : extra[i]
      const r = el.getBoundingClientRect()
      // inset a little so nothing rests on a rounded corner
      if (r.width > 12) next.push({ el, x0: r.left - c.left + 4, x1: r.right - c.left - 4, y: r.top - c.top })
    }
    for (const p of s.pieces) {
      const old = p.on
      if (!old) continue
      const now = next.find((l) => l.el === old.el)
      if (now) {
        p.x += now.x0 - old.x0
        p.y += now.y - old.y
      }
      if (now && p.x < now.x1) p.on = now
      else {
        p.on = null
        p.m = 0
      }
    }
    s.ledges = next
  }

  const burst = (canvas: HTMLCanvasElement, reduced: boolean) => {
    const host = hostRef.current
    if (!host) return
    const c = canvas.getBoundingClientRect()
    const from = ((origin && host.querySelector(origin)) || host).getBoundingClientRect()
    const ox = from.left + from.width / 2 - c.left
    const oy = from.top + from.height / 2 - c.top
    // however low in the wrapper it starts, the burst has to clear the top edge to come down on it
    const climb = clamp(oy - TOP, 0, 400)
    const palette = colors.length ? colors : COLORS
    for (let i = 0; i < COUNT[intensity]; i++) {
      const angle = -TAU / 4 + rand(-1.15, 1.15)
      const speed = POWER[intensity] * rand(0.3, 1)
      const dot = Math.random() < 0.2
      const w = dot ? rand(4, 6) : rand(6, 10)
      const p: Piece = {
        x: ox + rand(-4, 4),
        y: oy + rand(-4, 4),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - climb * rand(1.7, 3.1),
        r: rand(0, TAU),
        vr: rand(-7, 7),
        a: rand(0, TAU),
        va: rand(5, 12) * (Math.random() < 0.5 ? -1 : 1),
        w,
        h: dot ? w : rand(3.5, 6),
        color: pick(palette),
        dot,
        m: 0,
        on: null,
        tr: 0,
        ta: 0,
      }
      if (reduced) {
        // No flight: the pieces are simply there, already lying on the edges.
        if (!s.ledges.length) return
        const l = pick(s.ledges)
        p.on = l
        p.m = 2
        p.r = rand(-0.45, 0.45)
        p.a = rand(-0.75, 0.75)
        p.x = rand(l.x0, l.x1)
        p.y = l.y - reach(p)
      }
      // at the cap, the newest piece replaces an old one
      if (s.pieces.length < MAX_PIECES) s.pieces.push(p)
      else s.pieces[s.next++ % MAX_PIECES] = p
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (s.queue || w !== s.w || h !== s.h) {
      s.w = w
      s.h = h
      measure(canvas)
    }
    for (; s.queue > 0; s.queue--) burst(canvas, reduced)

    ctx.clearRect(0, 0, w, h)
    const list = s.pieces
    // a new touch starts its own sweep instead of being joined to the last one
    const fresh = s.px < -1e3 || (pointer.down && !s.down)
    const sx = fresh ? 0 : pointer.x - s.px
    const sy = fresh ? 0 : pointer.y - s.py
    const span = sx * sx + sy * sy
    s.px = pointer.x
    s.py = pointer.y
    s.down = pointer.down
    const drag = Math.exp(-3 * dt)
    const ease = Math.min(1, dt * 12)
    let moving = false

    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]
      let gone = false

      if (span > 0.2 && (p.m === 1 || p.m === 2)) {
        const back = clamp(((pointer.x - p.x) * sx + (pointer.y - p.y) * sy) / span, 0, 1)
        const dx = p.x - pointer.x + sx * back
        const dy = p.y - pointer.y + sy * back
        if (dx * dx + dy * dy < 484) {
          // knocked off: it tumbles away and does not land again
          gone = reduced
          p.m = 3
          p.on = null
          p.vx = clamp(pointer.vx * 0.45, -520, 520) + rand(-70, 70)
          p.vy = Math.min(0, pointer.vy * 0.3) - rand(90, 260)
          p.vr = rand(-14, 14)
          p.va = rand(7, 14)
        }
      }

      if (p.m === 0 || p.m === 3) {
        moving = true
        p.a += p.va * dt
        p.r += p.vr * dt
        // paper: heavy drag, a sideways flutter tied to the tumble, and a fall that is slower face-on
        p.vx = p.vx * drag + Math.sin(p.a * 0.5) * 220 * dt
        p.vy = p.vy * drag + GRAVITY * dt * (0.65 + 0.35 * Math.abs(Math.cos(p.a)))
        const before = p.y
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.m === 0 && p.vy > 0) {
          for (const l of s.ledges) {
            if (before < l.y && p.y >= l.y && p.x > l.x0 && p.x < l.x1) {
              p.m = 1
              p.on = l
              p.vx = p.vy = 0
              p.tr = Math.round(p.r / Math.PI) * Math.PI + rand(-0.45, 0.45)
              p.ta = Math.round(p.a / Math.PI) * Math.PI + rand(-0.75, 0.75)
              break
            }
          }
        }
        if (p.y > h + 12) gone = true
      }
      if (p.m === 1 && p.on) {
        // ease flat onto the edge, then go to sleep
        p.r += (p.tr - p.r) * ease
        p.a += (p.ta - p.a) * ease
        p.y = p.on.y - reach(p)
        if (Math.abs(p.tr - p.r) + Math.abs(p.ta - p.a) < 0.02) p.m = 2
        else moving = true
      }

      if (gone) {
        list[i] = list[list.length - 1]
        list.pop()
        continue
      }

      const flip = Math.cos(p.a)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.r)
      ctx.scale(1, Math.max(0.15, Math.abs(flip)))
      // the back of the paper is a touch duller; pieces fade as they leave the canvas
      ctx.globalAlpha = clamp(Math.min((h - p.y) / 50, p.y / 24), 0, 1) * (flip < 0 ? 0.72 : 1)
      ctx.fillStyle = p.color
      if (p.dot) {
        ctx.beginPath()
        ctx.arc(0, 0, p.w / 2, 0, TAU)
        ctx.fill()
      } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
    }
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) s.pieces.length = 0
    if (seen.current === trigger) return
    seen.current = trigger
    if (!enabled) return
    s.queue = Math.min(s.queue + 1, 3)
    wake()
  }, [trigger, enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} bleed={[TOP, SIDE, DROP, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
