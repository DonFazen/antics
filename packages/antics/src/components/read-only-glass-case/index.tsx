import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ReadOnlyGlassCaseProps extends AnticProps {
  /** The region that is read-only for now: a form, an editor, a card. */
  children: ReactNode
  /** Read-only state. The pane lifts away when this turns false. Default true. */
  locked?: boolean
  /** The plain label under the case saying why, and when editing returns. Always visible while locked. */
  label?: ReactNode
  /** Glass, glare and smudge colour. Default a cool white; pass a dark blue-grey on light pages. */
  color?: string
  /** Corner radius of the pane, in px. Default 12. */
  radius?: number
  className?: string
  style?: CSSProperties
}

const MAX_MARKS = 8
const MAX_RINGS = 4
const FADE = 6 // seconds for a fresh print to fade to a faint trace

/**
 * A pane of glass over a read-only region. Clicking or typing taps the glass:
 * a ripple spreads, the pane shivers and a fingerprint is left behind that
 * fades to a faint trace. The glare follows the pointer. When `locked` turns
 * false the pane lifts away and the content is yours again.
 */
export function ReadOnlyGlassCase({
  children,
  locked = true,
  label = 'Read-only for now',
  color = '#dbe9ff',
  radius = 12,
  className,
  style,
  ...schedule
}: ReadOnlyGlassCaseProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    marks: [] as { x: number; y: number; r: number; a: number }[],
    rings: [] as { x: number; y: number; a: number }[],
    lift: locked ? 0 : 1, // 0 pane down, 1 pane gone
    knock: 0,
    gx: -1, // smoothed pointer x the glare follows
    seeded: false,
    locked,
  }).current
  s.locked = locked

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (w < 8) return false
    const goal = s.locked ? 0 : 1
    if (reduced) s.lift = goal
    else if (s.lift < goal) s.lift = Math.min(goal, s.lift + dt / 0.55)
    else if (s.lift > goal) s.lift = Math.max(goal, s.lift - dt / 0.55)
    if (s.lift >= 1) {
      s.marks.length = s.rings.length = 0
      s.seeded = false
      return false
    }
    if (!s.seeded) {
      // A couple of old prints so the glass reads as glass before anyone touches it.
      s.seeded = true
      s.marks.push({ x: w * 0.74, y: h * 0.32, r: -0.5, a: 99 }, { x: w * 0.17, y: h * 0.72, r: 0.45, a: 99 })
    }
    const e = s.lift * s.lift * (3 - 2 * s.lift)
    const see = 1 - e
    const tx = pointer.inside ? pointer.x : w / 2
    if (s.gx < 0 || reduced) s.gx = tx
    else s.gx += (tx - s.gx) * Math.min(1, dt * 6)
    s.knock = Math.max(0, s.knock - dt * 3)
    let moving = s.lift !== goal || s.knock > 0 || Math.abs(tx - s.gx) > 0.5

    ctx.save()
    ctx.translate(0, -e * (h + 8) + Math.sin(s.knock * 22) * 2 * s.knock)
    ctx.fillStyle = ctx.strokeStyle = color
    ctx.beginPath()
    ctx.roundRect(0.5, 0.5, w - 1, h - 1, radius)
    ctx.globalAlpha = 0.05 * see
    ctx.fill()
    ctx.save()
    ctx.clip()

    /* glare: two slanted streaks that slide against the pointer */
    const g = w * 0.32 - (s.gx - w / 2) * 0.3
    for (let k = 0; k < 2; k++) {
      const x = g + k * 52
      const wide = k ? 12 : 34
      ctx.globalAlpha = (k ? 0.05 : 0.085) * see
      ctx.beginPath()
      ctx.moveTo(x + h * 0.45, 0)
      ctx.lineTo(x + h * 0.45 + wide, 0)
      ctx.lineTo(x + wide, h)
      ctx.lineTo(x, h)
      ctx.fill()
    }

    /* fingerprints: nested arches around a small loop */
    ctx.lineWidth = 1.1
    ctx.lineCap = 'round'
    for (const m of s.marks) {
      if (reduced) m.a = 99
      else if (m.a < FADE) {
        m.a += dt
        moving = true
      }
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(m.r)
      ctx.globalAlpha = Math.max(0.16, 0.55 - (m.a / FADE) * 0.39) * see
      for (let i = 0; i < 5; i++) {
        ctx.beginPath()
        ctx.ellipse(0, i * 1.3, 2.4 + i * 2.3, 3.2 + i * 3, 0, i ? Math.PI * 1.06 : 0, i ? Math.PI * 1.94 : TAU)
        ctx.stroke()
      }
      ctx.restore()
    }

    /* tap ripples */
    ctx.lineWidth = 1.5
    for (let i = s.rings.length - 1; i >= 0; i--) {
      const r = s.rings[i]
      r.a += dt
      if (r.a > 0.7 || reduced) {
        s.rings.splice(i, 1)
        continue
      }
      moving = true
      const q = r.a / 0.7
      const size = 6 + 80 * q * (2 - q)
      ctx.globalAlpha = 0.6 * (1 - q) * see
      ctx.beginPath()
      ctx.arc(r.x, r.y, size, 0, TAU)
      ctx.moveTo(r.x + size * 0.55, r.y)
      ctx.arc(r.x, r.y, size * 0.55, 0, TAU)
      ctx.stroke()
    }
    ctx.restore()

    /* frame and the four fixings */
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.4 * see
    ctx.beginPath()
    ctx.roundRect(0.5, 0.5, w - 1, h - 1, radius)
    ctx.stroke()
    ctx.globalAlpha = 0.55 * see
    const inset = Math.max(9, radius * 0.8)
    ctx.beginPath()
    for (let k = 0; k < 4; k++) {
      const x = k & 1 ? w - inset : inset
      const y = k & 2 ? h - inset : inset
      ctx.moveTo(x + 2.2, y)
      ctx.arc(x, y, 2.2, 0, TAU)
    }
    ctx.fill()
    ctx.restore()
    return !reduced && moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = host.current
    if (!el || !enabled) return
    const tap = (x: number, y: number) => {
      if (!s.locked) return
      if (s.marks.length >= MAX_MARKS) s.marks.shift()
      s.marks.push({ x, y, r: rand(-0.9, 0.9), a: 0 })
      if (s.rings.length < MAX_RINGS) s.rings.push({ x, y, a: 0 })
      s.knock = 1
      wake()
    }
    const down = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      tap(e.clientX - r.left, e.clientY - r.top)
    }
    // Typing at a read-only field taps the glass in front of it.
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.key.length > 1 && e.key !== 'Backspace' && e.key !== 'Enter') return
      const r = el.getBoundingClientRect()
      const t = (e.target as Element).getBoundingClientRect()
      const half = Math.min(60, t.width / 2 - 12)
      tap(t.left + t.width / 2 - r.left + rand(-half, half), t.top + t.height / 2 - r.top + rand(-4, 4))
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('keydown', key)
    }
  }, [enabled])

  useEffect(wake, [locked])

  return (
    <div className={className} style={style} data-antic="">
      <AnticHost canvasRef={ref} hostRef={host}>
        {children}
      </AnticHost>
      <div role="status" style={{ marginTop: 8, fontSize: '.85em', opacity: 0.8, visibility: locked ? undefined : 'hidden' }}>
        {label}
      </div>
    </div>
  )
}
