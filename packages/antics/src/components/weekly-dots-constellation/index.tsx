import { useEffect, useRef, type CSSProperties } from 'react'
import { TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface WeeklyDotsConstellationProps extends AnticProps {
  /** One entry per day, `true` when that day's goal is done. When every day is done the dots become a constellation. Up to 12. */
  days: boolean[]
  /** Labels under the dots. Pass `null` for none. Default `M T W T F S S`. */
  labels?: string[] | null
  /** How far the stars drift out of line and how big they twinkle. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Colour of done days, stars and lines. */
  color?: string
  /** Colour of the rings for days not done yet. */
  dim?: string
  /** Height of the dot area in px. Default 84. */
  height?: number
  className?: string
  style?: CSSProperties
}

interface Star {
  x: number
  y: number
  vx: number
  vy: number
  /** Home: where the spring pulls it. */
  hx: number
  hy: number
  on: boolean
  /** Reached by the line yet. */
  lit: boolean
  /** Twinkle progress, 0 to 1 (1 is over). */
  tw: number
  /** Size bump when its day is ticked, 1 falling to 0. */
  pop: number
}

const MAX_STARS = 12
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
/** The constellation: how far each star sits from its place in the row. */
const SX = [0.1, -0.2, 0.25, -0.1, 0.2, -0.05, -0.25]
const SY = [0.45, -0.6, -0.1, 0.7, 0.2, -0.8, -0.05]
const DRIFT = { low: 0.4, medium: 0.8, high: 1 }
const TWINKLE = { low: 0, medium: 1, high: 1.7 }
const R = 5
const GAP = 9 // lines stop short of the stars, as on a star chart
const PULL = 150 // spring to home
const LINK = 55 // spring between neighbours, so a tug travels down the line
const DAMP = 9

/**
 * A week of day dots. When the last one is filled the dots drift into a
 * constellation, a line runs from star to star and each twinkles once.
 * Drag any star: the lines stretch and everything springs back.
 */
export function WeeklyDotsConstellation({
  days,
  labels = WEEK,
  intensity = 'medium',
  color = '#ffd76a',
  dim = 'rgba(140,150,172,.6)',
  height = 84,
  className,
  style,
  ...schedule
}: WeeklyDotsConstellationProps) {
  const enabled = useEnabled(schedule)
  const n = Math.min(days.length, MAX_STARS)
  const count = days.slice(0, n).filter(Boolean).length
  const all = enabled && n > 1 && count === n
  const s = useRef({ stars: [] as Star[], form: 0, link: 0, drag: -1, was: false, init: false }).current

  /** Index of the star under a point in canvas pixels, or -1. */
  const near = (x: number, y: number) => {
    let best = -1
    let d = 18 * 18
    s.stars.forEach((st, i) => {
      const q = (st.x - x) ** 2 + (st.y - y) ** 2
      if (q < d) {
        d = q
        best = i
      }
    })
    return best
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    const stars = s.stars
    while (stars.length < n) stars.push({ x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, on: false, lit: false, tw: 1, pop: 0 })
    stars.length = n
    const still = reduced || !enabled || !s.init
    const live = all && !still
    const goal = all ? 1 : 0
    const end = goal * (n - 1)
    if (still) {
      s.form = goal
      s.link = end
    } else {
      s.form += (goal - s.form) * Math.min(1, dt * 4)
      if (Math.abs(goal - s.form) < 0.002) s.form = goal
      s.link = clamp(s.link + (all ? 6 : -16) * dt, 0, n - 1)
    }

    if (pointer.down && !s.was && live) {
      s.drag = near(pointer.x, pointer.y)
      if (s.drag >= 0) stars[s.drag].tw = 0 // a touched star twinkles
    }
    if (!pointer.down || !live) s.drag = -1
    s.was = pointer.down
    const host = canvas.parentElement
    if (host) host.style.cursor = live && (s.drag >= 0 || near(pointer.x, pointer.y) >= 0) ? 'grab' : ''

    const col = w / Math.max(1, n)
    const mid = h / 2
    const drift = DRIFT[intensity] * s.form
    let moving = s.form !== goal || s.link !== end || s.drag >= 0

    for (let i = 0; i < n; i++) {
      const st = stars[i]
      const k = i % 7
      st.hx = col * (i + 0.5) + SX[k] * col * drift
      st.hy = mid + SY[k] * (mid - 12) * drift
      const on = !!days[i]
      if (on && !st.on && !still) st.pop = 1
      st.on = on
      if (still) {
        st.x = st.hx
        st.y = st.hy
        st.vx = st.vy = st.pop = 0
        st.tw = 1
        st.lit = all
      } else if (i === s.drag) {
        st.x = clamp(pointer.x, 6, w - 6)
        st.y = clamp(pointer.y, 6, h - 6)
        st.vx = st.vy = 0
      } else {
        let ax = PULL * (st.hx - st.x)
        let ay = PULL * (st.hy - st.y)
        if (all)
          for (let d = -1; d < 2; d += 2) {
            const o = stars[i + d]
            if (o) {
              ax += LINK * (o.x - o.hx - st.x + st.hx)
              ay += LINK * (o.y - o.hy - st.y + st.hy)
            }
          }
        st.vx += (ax - DAMP * st.vx) * dt
        st.vy += (ay - DAMP * st.vy) * dt
        st.x += st.vx * dt
        st.y += st.vy * dt
        if (Math.abs(st.vx) + Math.abs(st.vy) > 2 || Math.abs(st.hx - st.x) + Math.abs(st.hy - st.y) > 0.3) moving = true
        else {
          st.x = st.hx
          st.y = st.hy
          st.vx = st.vy = 0
        }
      }
      // the line lights each star as it arrives
      if (all && !st.lit && s.link >= i - 0.01) {
        st.lit = true
        st.tw = 0
      }
      if (!all) st.lit = false
      if (st.tw < 1) {
        st.tw = Math.min(1, st.tw + dt * 2)
        moving = true
      }
      if (st.pop > 0) {
        st.pop = Math.max(0, st.pop - dt * 4)
        moving = true
      }
    }

    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.25
    ctx.lineCap = 'round'
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    for (let i = 0; i < n - 1; i++) {
      const part = clamp(s.link - i, 0, 1)
      if (!part) break
      const a = stars[i]
      const b = stars[i + 1]
      const len = Math.hypot(b.x - a.x, b.y - a.y)
      if (len < GAP * 2 + 2) continue
      const ux = (b.x - a.x) / len
      const uy = (b.y - a.y) / len
      const to = GAP + (len - GAP * 2) * part
      ctx.moveTo(a.x + ux * GAP, a.y + uy * GAP)
      ctx.lineTo(a.x + ux * to, a.y + uy * to)
    }
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.shadowColor = color

    for (let i = 0; i < n; i++) {
      const st = stars[i]
      const tw = Math.sin(Math.PI * st.tw)
      const r = R * (1 - 0.45 * s.form) * (1 + 0.6 * st.pop)
      ctx.beginPath()
      if (!st.on) {
        ctx.shadowBlur = 0
        ctx.strokeStyle = dim
        ctx.lineWidth = 1.5
        ctx.arc(st.x, st.y, R - 0.75, 0, TAU)
        ctx.stroke()
        continue
      }
      ctx.shadowBlur = 10 * s.form + 8 * tw
      ctx.arc(st.x, st.y, r, 0, TAU)
      // a four-point sparkle that grows out of the dot, and flares when it twinkles
      const len = s.form * (6.5 + 8 * tw * TWINKLE[intensity])
      if (len > r)
        for (let k = 0; k < 8; k++) {
          const a = (k * TAU) / 8 + tw * 0.5
          const d = k % 2 ? len * 0.22 : len
          const x = st.x + Math.cos(a) * d
          const y = st.y + Math.sin(a) * d
          if (k) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
      ctx.fill()
    }
    ctx.shadowBlur = 0
    // the first frame after it turns on is drawn still, so a finished week does not replay on every page load
    s.init = enabled && w > 0
    return moving && !still
  }

  // the dots are real UI, so the canvas always runs; `active` only turns the constellation off
  const { ref, wake } = useAnticCanvas(draw)

  useEffect(() => wake(), [days.join(), enabled, intensity, color, dim, height])

  // a press that lands on a star must not start a text selection or a scroll
  useEffect(() => {
    if (!all) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      if (!c || !p) return
      const r = c.getBoundingClientRect()
      if (near(p.clientX - r.left, p.clientY - r.top) >= 0) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [all])

  return (
    <div className={className} data-antic="" role="img" aria-label={`${count} of ${n} days done`} style={{ position: 'relative', ...style }}>
      <div style={{ position: 'relative', height }}>
        <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      </div>
      {labels && (
        <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, textAlign: 'center', fontSize: 11, opacity: 0.6 }}>
          {labels.slice(0, n).map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>
      )}
    </div>
  )
}
