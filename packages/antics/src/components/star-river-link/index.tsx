import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface StarRiverLinkProps extends AnticProps {
  /** The header or bar the night sky sits above. */
  children: ReactNode
  /** Star colour. Default pale gold. */
  color?: string
  /** Colour of the drawn path. Default sky blue. */
  accent?: string
  /** Seconds a finished path shimmers before the sky resets. Default 5. */
  hold?: number
  /** How many small stars, 3 to 60. By default it follows the width. */
  count?: number
  /** Called when the two bright stars are joined, with how many small stars the path passed through. */
  onLink?: (stars: number) => void
  className?: string
  style?: CSSProperties
}

interface Star {
  x: number
  y: number
  r: number
  ph: number
}

const TOP = 96 // height of the sky above the element
const MAX_STARS = 24
const DUST = 44
const GRAB = 20
// phases
const IDLE = 0
const DRAW = 1
const LINKED = 2
const FADE = 3

/** Distance from point p to segment a-b. */
function distSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax
  const dy = by - ay
  const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(px - ax - dx * k, py - ay - dy * k)
}

function star4(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? r * 0.26 : r
    ctx.lineTo(x + Math.sin((i * TAU) / 8) * d, y - Math.cos((i * TAU) / 8) * d)
  }
  ctx.fill()
}

/**
 * A strip of night sky above whatever you wrap, with a bright star at each
 * end and the river of stars between them. Drag from one bright star to the
 * other, threading the small stars on the way, and the path shimmers.
 */
export function StarRiverLink({
  children,
  color = '#ffe9b0',
  accent = '#8fd3ff',
  hold = 5,
  count,
  onLink,
  className,
  style,
  ...schedule
}: StarRiverLinkProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    stars: [] as Star[],
    dust: new Float32Array(DUST * 2),
    path: [] as number[],
    phase: IDLE,
    tm: 0,
    fade: 0,
    /** Fade-in of a fresh sky, 0 to 1. */
    born: 1,
    done: false,
    w: 0,
    lx: 0,
    ly: 0,
    /** Bright star that was just pressed, or -1. */
    press: -1,
  }).current

  const scatter = (w: number) => {
    s.w = w
    s.path.length = 0
    s.phase = IDLE
    s.stars = [
      { x: 26, y: TOP * 0.66, r: 8, ph: 0 },
      { x: w - 26, y: TOP * 0.3, r: 8, ph: 2 },
    ]
    const n = count ? clamp(Math.round(count), 3, 60) : clamp(Math.round(w / 30), 5, MAX_STARS - 2)
    for (let i = 0; i < n; i++) {
      s.stars.push({ x: 60 + ((w - 120) * (i + rand(0.15, 0.85))) / n, y: rand(12, TOP - 12), r: rand(1.1, 2), ph: rand(0, TAU) })
    }
    // the river: a slanted band of dust through the middle
    for (let i = 0; i < DUST; i++) {
      const y = rand(2, TOP - 2)
      s.dust[i * 2] = w / 2 + (rand() + rand() - 1) * w * 0.2 + (y - TOP / 2) * 0.9
      s.dust[i * 2 + 1] = y
    }
  }

  /** Index of the bright star under this canvas point, or -1. */
  const bright = (x: number, y: number) => {
    for (let i = 0; i < 2 && i < s.stars.length; i++) if (Math.hypot(x - s.stars[i].x, y - s.stars[i].y) < GRAB) return i
    return -1
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return
    if (Math.abs(w - s.w) > 1) scatter(w)
    const { stars, path } = s
    const px = pointer.x
    const py = pointer.y
    ctx.clearRect(0, 0, w, h)

    /* input */
    const from = s.press
    s.press = -1
    if (from >= 0) {
      s.phase = DRAW
      path.length = 0
      path.push(from)
      s.lx = px
      s.ly = py
    } else if (s.phase === DRAW) {
      if (!pointer.down) {
        s.phase = FADE
        s.fade = 1
        s.done = false
      } else {
        const had = path.length
        for (let i = 2; i < stars.length; i++) {
          if (!path.includes(i) && distSeg(stars[i].x, stars[i].y, s.lx, s.ly, px, py) < 13) path.push(i)
        }
        if (path.length > had + 1) {
          // a fast stroke passed several at once: thread them in the order it met them
          const along = (i: number) => stars[i].x * (px - s.lx) + stars[i].y * (py - s.ly)
          path.push(...path.splice(had).sort((a, b) => along(a) - along(b)))
        }
        const goal = stars[1 - path[0]]
        if (distSeg(goal.x, goal.y, s.lx, s.ly, px, py) < GRAB) {
          path.push(1 - path[0])
          s.phase = LINKED
          s.tm = 0
          onLink?.(path.length - 2)
        }
        s.lx = px
        s.ly = py
      }
    }
    if (s.phase === LINKED && !reduced && (s.tm += dt) > hold) {
      s.phase = FADE
      s.fade = 1
      s.done = true
    }
    if (s.phase === FADE && (s.fade -= reduced ? 1 : dt * 1.4) <= 0) {
      if (s.done) {
        scatter(w)
        s.born = reduced ? 1 : 0
      }
      path.length = 0
      s.phase = IDLE
    }
    s.born = Math.min(1, s.born + dt * 1.2)
    const linked = s.phase === LINKED
    const a = s.phase === FADE ? Math.max(0, s.fade) : 1
    const sky = s.done && s.phase === FADE ? a : s.born

    /* river dust */
    ctx.fillStyle = color
    ctx.globalAlpha = 0.3 * sky
    for (let i = 0; i < DUST; i++) ctx.fillRect(s.dust[i * 2], s.dust[i * 2 + 1], 1.3, 1.3)

    /* the path so far, and the loose end following the pointer */
    if (path.length) {
      ctx.strokeStyle = accent
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath()
      for (const i of path) ctx.lineTo(stars[i].x, stars[i].y)
      if (s.phase === DRAW) ctx.lineTo(px, py)
      ctx.globalAlpha = 0.16 * a
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.globalAlpha = (linked ? 0.95 : 0.7) * a
      ctx.lineWidth = 1.5
      ctx.stroke()
      if (linked && !reduced) {
        // lights run along the finished path, and each star on it rings once
        let total = 0
        for (let i = 1; i < path.length; i++) total += Math.hypot(stars[path[i]].x - stars[path[i - 1]].x, stars[path[i]].y - stars[path[i - 1]].y)
        ctx.fillStyle = '#fff'
        for (let k = 0; k < 3; k++) {
          let d = ((s.tm * 0.3 + k / 3) % 1) * total
          for (let i = 1; i < path.length; i++) {
            const p = stars[path[i - 1]]
            const q = stars[path[i]]
            const len = Math.hypot(q.x - p.x, q.y - p.y)
            if (d <= len) {
              ctx.globalAlpha = 0.9
              ctx.beginPath()
              ctx.arc(p.x + ((q.x - p.x) * d) / (len || 1), p.y + ((q.y - p.y) * d) / (len || 1), 2.2, 0, TAU)
              ctx.fill()
              break
            }
            d -= len
          }
        }
        ctx.lineWidth = 1
        for (let i = 0; i < path.length; i++) {
          const age = (s.tm - i * 0.07) / 0.7
          if (age <= 0 || age >= 1) continue
          ctx.globalAlpha = 1 - age
          ctx.beginPath()
          ctx.arc(stars[path[i]].x, stars[path[i]].y, 4 + age * 22, 0, TAU)
          ctx.stroke()
        }
      }
    }

    /* stars */
    for (let i = stars.length - 1; i >= 0; i--) {
      const p = stars[i]
      const on = path.includes(i)
      const tw = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * (1.2 + (p.ph % 1)) + p.ph)
      ctx.fillStyle = color
      if (i > 1) {
        ctx.globalAlpha = (on ? 1 : 0.4 + 0.4 * tw) * sky
        ctx.beginPath()
        ctx.arc(p.x, p.y, on ? p.r + 1.2 : p.r, 0, TAU)
        ctx.fill()
        continue
      }
      // the two bright stars: a soft glow, four points, and a ring that invites a press
      const big = linked ? 1.25 + 0.2 * tw : on ? 1.15 : 1
      ctx.globalAlpha = 0.16
      ctx.beginPath()
      ctx.arc(p.x, p.y, 13 * big, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
      star4(ctx, p.x, p.y, p.r * big)
      if (s.phase === IDLE || (s.phase === DRAW && !on)) {
        ctx.strokeStyle = s.phase === DRAW ? accent : color
        ctx.lineWidth = 1
        ctx.globalAlpha = 0.25 + 0.3 * tw
        ctx.beginPath()
        ctx.arc(p.x, p.y, 13 + 3 * tw, 0, TAU)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    return !reduced
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // A drag that starts on a bright star should not select text or scroll the page.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const r = ref.current?.getBoundingClientRect()
      const p = 'touches' in e ? e.touches[0] : e
      const i = r && p ? bright(p.clientX - r.left, p.clientY - r.top) : -1
      if (i < 0) return
      e.preventDefault()
      s.press = i
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, 0, 0, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
