import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface CloverPatchHuntProps extends AnticProps {
  /** The card or container the clover grows along the bottom of. */
  children: ReactNode
  /** Height of the tallest stems in px. Default 20. */
  height?: number
  /** Leaf greens, dark to light. */
  colors?: [string, string, string]
  /** Colour of the glint and sparkles around the four-leaf clover. */
  gold?: string
  /** Seconds a found clover stays up before a new one hides somewhere else. 0 keeps it. Default 5. */
  rehide?: number
  /** Called when the four-leaf clover is found. */
  onFind?: () => void
  className?: string
  style?: CSSProperties
}

interface Clover {
  x: number // root, px from the element's left edge
  len: number
  size: number
  lean: number // resting angle
  a: number // current angle
  v: number
  c: number // colour index
  d: number // grow-in delay, 0 to 1
}

const SIDE = 34 // canvas reach left and right, so parted stems at the ends are not cut off
const ABOVE = 50 // and above, for a found clover on a short element
const BELOW = 6 // and below the bottom edge
const MAX = 90
const PART = 38 // how far the cursor pushes stems aside
const GRAB = 13 // press this close to the lucky head to pick it

const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2

/**
 * A patch of shamrocks sprouts along the bottom edge of whatever you wrap and
 * parts as the cursor brushes through. One four-leaf clover hides among them:
 * press it and it springs up with a sparkle.
 */
export function CloverPatchHunt({
  children,
  height = 20,
  colors = ['#2e9b57', '#43b56b', '#63c97e'],
  gold = '#ffd75e',
  rehide = 5,
  onFind,
  className,
  style,
  ...schedule
}: CloverPatchHuntProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    list: [] as Clover[],
    span: 0,
    grow: 0,
    lucky: { x: 0, len: 0, size: 1.15, lean: 0, a: 0, v: 0, c: 2, d: 0 } as Clover,
    state: 0, // 0 hidden, 1 found, 2 tucking back in
    up: 0, // how far the found clover has risen, 0 to 1
    tap: false, // a press waiting for the next frame
    hx: -1e4, // lucky head, canvas px
    hy: 0,
    timer: 0,
  }).current

  const hide = () => {
    s.lucky.x = s.span * rand(0.12, 0.88)
    s.lucky.lean = rand(-0.2, 0.2)
    s.lucky.len = height * 0.56
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const span = w - SIDE * 2
    ctx.clearRect(0, 0, w, h)
    if (span <= 0) return false
    const base = h - BELOW
    if (Math.abs(span - s.span) > 1) {
      s.span = span
      const n = clamp((span / 6.5) | 0, 4, MAX)
      s.list.length = 0
      for (let i = 0; i < n; i++) {
        const lean = rand(-0.28, 0.28)
        s.list.push({
          x: ((i + rand(0.1, 0.9)) * span) / n,
          len: height * (i % 2 ? rand(0.38, 0.6) : rand(0.68, 1)),
          size: rand(0.85, 1.15),
          lean,
          a: lean + 0.55, // first frames: the patch sways in as if a gust just passed
          v: 0,
          c: (rand(0, 3) | 0) % 3,
          d: Math.random(),
        })
      }
      // tall ones at the back, short ones in front
      s.list.sort((p, q) => q.len - p.len)
      hide()
    }
    s.grow = reduced ? 1 : Math.min(1, s.grow + dt * 0.9)

    const px = pointer.x
    const py = pointer.y
    const inBand = py > base - height - 28 && py < base + 14
    const swish = clamp(pointer.vx / 700, -1, 1) * 0.5
    const lucky = s.lucky
    let moving = s.grow < 1

    /* the four-leaf one: found by pressing its head */
    if (s.tap && !s.state && Math.hypot(px - s.hx, py - s.hy) < GRAB) {
      s.state = 1
      onFind?.()
      clearTimeout(s.timer)
      if (rehide > 0) {
        s.timer = window.setTimeout(() => {
          s.state = 2
          wake()
        }, rehide * 1000)
      }
    }
    s.tap = false
    if (s.state === 1 && s.up < 1) s.up = reduced ? 1 : Math.min(1, s.up + dt * 1.7)
    if (s.state === 2) {
      s.up = reduced ? 0 : Math.max(0, s.up - dt * 3)
      if (!s.up) {
        s.state = 0
        hide()
      }
    }
    if (s.up > 0 && s.up < 1) moving = true

    const lx = SIDE + lucky.x
    const rise = s.up ? back(s.up) : 0
    const llen = lerp(lucky.len, height + 24, rise) * (s.grow < 1 ? s.grow : 1)
    const la = lucky.lean * (1 - s.up) + Math.sin(s.up * TAU * 1.5) * 0.3 * (1 - s.up)
    s.hx = lx + Math.sin(la) * llen
    s.hy = base - Math.cos(la) * llen
    // hidden: drawn first, so the others grow over it
    if (!s.up) clover(ctx, lx, base, llen, la, lucky.size, 4, colors[2])

    for (let i = 0; i < s.list.length; i++) {
      const c = s.list[i]
      const bx = SIDE + c.x
      const d = bx + Math.sin(c.lean) * c.len - px
      const f = inBand ? Math.max(0, 1 - Math.abs(d) / PART) : 0
      const target = c.lean + (d < 0 ? -1 : 1) * f * f * 1.15 + swish * f
      if (reduced) c.a = c.lean
      else {
        c.v += ((target - c.a) * 140 - c.v * 8) * dt
        c.a += c.v * dt
        if (Math.abs(c.v) > 0.03 || Math.abs(target - c.a) > 0.004) moving = true
      }
      const g = clamp(s.grow * 1.7 - c.d * 0.7, 0, 1)
      if (g > 0) clover(ctx, bx, base, c.len * g * (2 - g), c.a, c.size * g, 3, colors[c.c])
    }

    if (s.up) {
      // found: lifted clear of the patch, glowing, with a ring of sparkles while it rises
      ctx.fillStyle = gold
      ctx.globalAlpha = 0.25 * Math.min(1, rise)
      ctx.beginPath()
      ctx.arc(s.hx, s.hy, 14 * rise, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
      clover(ctx, lx, base, llen, la, lerp(lucky.size, 2.1, rise), 4, colors[2])
      if (s.state === 1 && s.up < 1) {
        ctx.globalAlpha = 1 - s.up
        for (let j = 0; j < 6; j++) {
          const ang = j * (TAU / 6) + 0.4
          glint(ctx, s.hx + Math.cos(ang) * (10 + 24 * s.up), s.hy + Math.sin(ang) * (10 + 24 * s.up), 4, gold)
        }
        ctx.globalAlpha = 1
      }
    } else if (inBand) {
      // a faint glint gives it away when the cursor is close
      const f = 1 - Math.abs(s.hx - px) / PART
      if (f > 0) {
        ctx.globalAlpha = f
        glint(ctx, s.hx + 4, s.hy - 4, 3.5, gold)
        ctx.globalAlpha = 1
      }
    }
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => () => clearTimeout(s.timer), [])

  // Stop the press from selecting text or scrolling, but only when it lands on the lucky clover.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      if (!c || !p || s.state) return
      const r = c.getBoundingClientRect()
      if (Math.hypot(p.clientX - r.left - s.hx, p.clientY - r.top - s.hy) < GRAB) e.preventDefault()
    }
    const press = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      if (!e.button) s.tap = true
    }
    window.addEventListener('pointerdown', press)
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[ABOVE, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** One clover: a curved stem from (bx, base) and `leaves` heart-shaped leaflets around its head. */
function clover(ctx: CanvasRenderingContext2D, bx: number, base: number, len: number, a: number, size: number, leaves: number, color: string) {
  const hx = bx + Math.sin(a) * len
  const hy = base - Math.cos(a) * len
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.moveTo(bx, base + 1)
  ctx.quadraticCurveTo(bx, base - len * 0.5, hx, hy)
  ctx.stroke()
  const r = 2.3 * size
  ctx.beginPath()
  for (let j = 0; j < leaves; j++) {
    // three leaves: one straight on from the stem; four: an X
    const ang = a - Math.PI / 2 + (j + (leaves > 3 ? 0.5 : 0)) * (TAU / leaves)
    const cx = hx + Math.cos(ang) * 3.3 * size
    const cy = hy + Math.sin(ang) * 3.3 * size
    const ox = -Math.sin(ang) * 1.25 * size
    const oy = Math.cos(ang) * 1.25 * size
    ctx.moveTo(cx + ox + r, cy + oy)
    ctx.arc(cx + ox, cy + oy, r, 0, TAU)
    ctx.moveTo(cx - ox + r, cy - oy)
    ctx.arc(cx - ox, cy - oy, r, 0, TAU)
  }
  // outline first, fill over it: only the outer rim survives, so neighbours do not merge into one blob
  ctx.strokeStyle = 'rgba(8,48,28,.5)'
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.3)'
  ctx.beginPath()
  ctx.arc(hx, hy, 0.9 * size, 0, TAU)
  ctx.fill()
}

/** A small four-point sparkle. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let j = 0; j < 8; j++) {
    const d = j % 2 ? r * 0.28 : r
    const ang = (j * TAU) / 8
    ctx.lineTo(x + Math.cos(ang) * d, y + Math.sin(ang) * d)
  }
  ctx.fill()
}
