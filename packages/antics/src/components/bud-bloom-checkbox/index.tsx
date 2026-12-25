import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface BudBloomCheckboxProps extends AnticProps {
  /** A list or form containing real checkboxes. */
  children: ReactNode
  /** Which elements grow a flower (anything with a `checked` property). Default `input[type="checkbox"]`. Up to 32. */
  selector?: string
  /** Radius of an open flower, in px. Default 9. */
  size?: number
  /** Petal colours, one per checkbox in turn. */
  colors?: readonly string[]
  /** Stem, leaf and bud colour. Default a spring green. */
  stem?: string
  className?: string
  style?: CSSProperties
}

interface Bloom {
  x: number
  y: number
  on: boolean
  /** 0 closed bud, 1 open flower; springs past 1 for a moment when it pops. */
  open: number
  v: number
  sway: number
  sv: number
}

interface Mote {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  c: string
}

const MAX = 32
const MAX_MOTES = 64
const BLEED = 24
const PETALS = ['#ff8fb1', '#ffd166', '#c79bff', '#7fd6ff', '#ff9f6b', '#f47fd0'] as const

/**
 * Every checkbox inside grows a small bud on its top edge. Checking the box
 * pops the bud open into a flower, unchecking folds it shut again, and the
 * flowers sway when the cursor brushes past. The checkboxes are untouched.
 */
export function BudBloomCheckbox({
  children,
  selector = 'input[type="checkbox"]',
  size = 9,
  colors = PETALS,
  stem = '#5fae5a',
  className,
  style,
  ...schedule
}: BudBloomCheckboxProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    els: [] as HTMLInputElement[],
    blooms: [] as Bloom[],
    motes: [] as Mote[],
    dirty: true,
    stale: false,
    all: null as boolean | null,
    w: 0,
    h: 0,
    px: -1e4,
    py: -1e4,
  }).current

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    const host = hostRef.current
    if (!host) return false
    const { els, blooms, motes } = s

    /* find the boxes again after anything that may have moved them */
    if (s.dirty || (s.stale && pointer.inside) || s.w !== w || s.h !== h) {
      s.dirty = s.stale = false
      s.w = w
      s.h = h
      const c = canvas.getBoundingClientRect()
      const found = host.querySelectorAll<HTMLInputElement>(selector)
      els.length = blooms.length = Math.min(found.length, MAX)
      for (let i = 0; i < els.length; i++) {
        const el = (els[i] = found[i])
        const r = el.getBoundingClientRect()
        const b = (blooms[i] ??= { x: 0, y: 0, on: !!el.checked, open: el.checked ? 1 : 0, v: 0, sway: 0, sv: 0 })
        b.x = r.left - c.left + Math.min(r.width * 0.25, 5)
        b.y = r.top - c.top + 1
      }
    }

    const R = size
    const L = R + 2 // stem length
    // the stretch the cursor covered since the last frame
    const ex = pointer.x - s.px
    const ey = pointer.y - s.py
    let moving = false
    let all = els.length > 0

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    ctx.lineWidth = 1.5
    ctx.strokeStyle = stem

    for (let i = 0; i < els.length; i++) {
      const b = blooms[i]
      const color = colors[i % colors.length]
      const on = !!els[i].checked
      if (on !== b.on) {
        b.on = on
        // a puff of pollen as it pops open
        if (on && !reduced) {
          for (let j = 0; j < 6 && motes.length < MAX_MOTES; j++) {
            motes.push({ x: b.x - 2, y: b.y - L, vx: rand(-45, 45), vy: rand(-70, -20), life: 1, c: color })
          }
        }
      }
      all &&= on
      const target = on ? 1 : 0
      if (reduced) {
        b.open = target
        b.v = b.sway = b.sv = 0
      } else {
        // an underdamped spring, so the flower overshoots a little and settles
        b.v += ((target - b.open) * 170 - b.v * 13) * dt
        b.open += b.v * dt
        // pushed along by a cursor whose path brushes it, however fast it goes by
        const fx = b.x - s.px
        const fy = b.y - L - s.py
        const u = clamp((fx * ex + fy * ey) / (ex * ex + ey * ey || 1), 0, 1)
        if ((fx - ex * u) ** 2 + (fy - ey * u) ** 2 < 500) b.sv = clamp(b.sv + clamp(ex, -40, 40) * 0.12, -5, 5)
        b.sv += (-b.sway * 90 - b.sv * 5) * dt
        b.sway = clamp(b.sway + b.sv * dt, -0.7, 0.7)
        if (Math.abs(target - b.open) > 0.002 || Math.abs(b.v) > 0.02 || Math.abs(b.sway) > 0.004 || Math.abs(b.sv) > 0.03) moving = true
      }

      /* stem and leaf */
      const hx = b.x - 2 + Math.sin(b.sway) * L
      const hy = b.y - Math.cos(b.sway) * L
      ctx.beginPath()
      ctx.moveTo(b.x, b.y)
      ctx.quadraticCurveTo(b.x, b.y - L * 0.5, hx, hy)
      ctx.stroke()
      ctx.fillStyle = stem
      ctx.beginPath()
      ctx.ellipse(b.x + 2.6, b.y - L * 0.36, 3, 1.4, -0.6 + b.sway, 0, TAU)
      ctx.fill()

      const o = clamp(b.open, 0, 1.3)
      /* the bud shrinks away as the petals take over */
      if (o < 0.97) {
        const k = 1 - o
        ctx.beginPath()
        ctx.ellipse(hx, hy, 2.7 * k, 3.9 * k, b.sway, 0, TAU)
        ctx.fill()
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(hx + Math.sin(b.sway) * 2.6 * k, hy - Math.cos(b.sway) * 2.6 * k, 1.5 * k, 0, TAU)
        ctx.fill()
      }
      if (o > 0.03) {
        ctx.fillStyle = color
        ctx.beginPath()
        for (let j = 0; j < 5; j++) {
          const a = b.sway + (j * TAU) / 5 - TAU / 4
          const ca = Math.cos(a)
          const sa = Math.sin(a)
          const rx = R * 0.5 * o
          const cx = hx + ca * R * 0.5 * o
          const cy = hy + sa * R * 0.5 * o
          ctx.moveTo(cx + ca * rx, cy + sa * rx)
          ctx.ellipse(cx, cy, rx, R * 0.32 * o, a, 0, TAU)
        }
        ctx.fill()
        ctx.fillStyle = '#ffd24a'
        ctx.beginPath()
        ctx.arc(hx, hy, R * 0.27 * o, 0, TAU)
        ctx.fill()
        ctx.fillStyle = 'rgba(160,90,0,.55)'
        ctx.beginPath()
        ctx.arc(hx, hy, R * 0.11 * o, 0, TAU)
        ctx.fill()
      }
    }

    s.px = pointer.x
    s.py = pointer.y

    /* the last box ticked: the whole bed gives a little bow */
    if (all && s.all === false && !reduced) {
      for (let i = 0; i < blooms.length; i++) {
        blooms[i].v += 3.5
        blooms[i].sv += rand(-3, 3)
      }
      moving = true
    }
    s.all = all

    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]
      m.life -= dt * 1.5
      if (m.life <= 0) {
        motes[i] = motes[motes.length - 1]
        motes.pop()
        continue
      }
      m.vy += 60 * dt
      m.x += m.vx * dt
      m.y += m.vy * dt
      ctx.globalAlpha = m.life
      ctx.fillStyle = m.c
      ctx.beginPath()
      ctx.arc(m.x, m.y, 1.4, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    if (moving || motes.length) return true
    // asleep: measure again when the cursor comes back, in case the layout moved meanwhile
    s.stale = true
    return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const host = hostRef.current
    if (!enabled || !host) return
    const mark = () => {
      s.dirty = true
      wake()
    }
    s.dirty = true
    host.addEventListener('change', mark)
    host.addEventListener('scroll', mark, true)
    return () => {
      host.removeEventListener('change', mark)
      host.removeEventListener('scroll', mark, true)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} bleed={BLEED} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
