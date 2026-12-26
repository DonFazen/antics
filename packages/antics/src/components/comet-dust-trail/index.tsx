import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CometDustTrailProps extends AnticProps {
  /** The area the trail lives in. Dust is shed only while the pointer is over it. */
  children: ReactNode
  /** CSS selector for the elements (inside the area) whose top edges catch dust. */
  surfaces?: string
  /** Spark colours, picked at random. */
  colors?: string[]
  /** Sparks shed per 100 px of pointer travel. Default 12. */
  density?: number
  /** Scale of the sparks. Default 1. */
  size?: number
  /** Downward pull in px/s². Default 900. */
  gravity?: number
  className?: string
  style?: CSSProperties
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  /** 0 flying, 1 has bounced once, 2 resting on an edge. */
  state: number
  c: number
  seed: number
  /** While resting: the element it lies on and how far along its edge. */
  on?: Element
  ox: number
}

const MAX_SPARKS = 180
const MAX_SURFACES = 32
const COLORS = ['#ffc857', '#ff8a5b', '#f25f8c', '#7cc6fe']
const SURFACES = '[data-dust], button, input, textarea, select'

/**
 * A cursor trail with weight: sparks shed by the pointer fall, bounce once on
 * the top edges of real elements and rest there, glowing, until they fade.
 * Whip the cursor to throw a longer arc; sweep through resting dust to kick it.
 */
export function CometDustTrail({
  children,
  surfaces = SURFACES,
  colors = COLORS,
  density = 12,
  size = 1,
  gravity = 900,
  className,
  style,
  ...schedule
}: CometDustTrailProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    sparks: [] as Spark[],
    pool: [] as Spark[],
    /** Catching boxes as [left, right, top, bottom], in canvas pixels, and their elements. */
    edges: new Float32Array(MAX_SURFACES * 4),
    els: [] as Element[],
    count: 0,
    scanned: 0,
    w: 0,
    h: 0,
    px: -1e4,
    py: 0,
    down: false,
    owed: 0,
  }).current

  /** Measure where the catching edges are right now. */
  const scan = (canvas: HTMLCanvasElement) => {
    s.count = s.els.length = 0
    const host = hostRef.current
    if (!host) return
    let found: NodeListOf<Element>
    try {
      found = host.querySelectorAll(surfaces)
    } catch {
      return // not a valid selector: dust simply falls through
    }
    const c = canvas.getBoundingClientRect()
    for (let i = 0; i < found.length && s.count < MAX_SURFACES; i++) {
      const r = found[i].getBoundingClientRect()
      if (r.width < 8 || !r.height) continue
      s.els.push(found[i])
      const k = s.count++ * 4
      s.edges[k] = r.left - c.left + 3 // stay off the rounded corners
      s.edges[k + 1] = r.right - c.left - 3
      s.edges[k + 2] = r.top - c.top
      s.edges[k + 3] = r.bottom - c.top
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const { sparks, pool, edges } = s
    const now = performance.now()
    const resized = w !== s.w || h !== s.h
    if (resized || (now - s.scanned > 120 && (pointer.inside || sparks.length > 0))) {
      scan(canvas)
      s.scanned = now
      s.w = w
      s.h = h
    }

    if (reduced) {
      // A light, still dusting on every edge. Nothing falls, no loop.
      for (let j = 0; j < s.count; j++) {
        const l = edges[j * 4]
        const span = edges[j * 4 + 1] - l
        for (let k = 0, n = Math.min(12, span / 16); k < n; k++) {
          const f = Math.abs(Math.sin(j * 12.9898 + k * 78.233) * 43758.5453) % 1
          ctx.globalAlpha = 0.5 + 0.4 * ((f * 7) % 1)
          ctx.fillStyle = colors[k % colors.length]
          ctx.beginPath()
          ctx.arc(l + f * span, edges[j * 4 + 2] - 1.5, (1 + ((f * 13) % 1)) * size, 0, TAU)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      return false
    }

    /* shed sparks along the path the pointer travelled since the last frame */
    const fresh = s.px < -1e3 || (pointer.down && !s.down) // first sighting, or a new touch somewhere else
    const x0 = fresh ? pointer.x : s.px
    const y0 = fresh ? pointer.y : s.py
    const dx = pointer.x - x0
    const dy = pointer.y - y0
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= w && y <= h
    if (dx || dy) {
      s.owed = Math.min(s.owed + (Math.min(Math.hypot(dx, dy), 240) * density) / 100, 24)
      const n = s.owed | 0
      s.owed -= n
      const tx = clamp(pointer.vx * 0.3, -700, 700)
      const ty = clamp(pointer.vy * 0.3, -700, 700)
      for (let k = 1; k <= n && sparks.length < MAX_SPARKS; k++) {
        // a fast pass can start and end outside the area: only the part inside sheds
        if (!inside(x0 + (dx * k) / n, y0 + (dy * k) / n)) continue
        const p = pool.pop() ?? ({} as Spark)
        p.x = x0 + (dx * k) / n + rand(-2, 2)
        p.y = y0 + (dy * k) / n + rand(-2, 2)
        p.vx = tx * rand(0.5, 1) + rand(-45, 45)
        p.vy = ty * rand(0.5, 1) + rand(-70, 10)
        p.r = rand(0.8, 1.9) * size
        p.life = rand(1.1, 1.8)
        p.state = 0
        p.c = (Math.random() * colors.length) | 0
        p.seed = rand(0, TAU)
        sparks.push(p)
      }
    }
    s.px = pointer.x
    s.py = pointer.y
    s.down = pointer.down
    const path = dx * dx + dy * dy || 1
    const swipe = Math.hypot(pointer.vx, pointer.vy) > 220
    ctx.lineCap = 'round'
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]
      p.life -= dt
      let alpha = Math.min(1, p.life / 0.35)
      if (p.state < 2) {
        const was = p.y
        p.vy += gravity * dt
        p.vx *= 1 - 0.8 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.vy > 0) {
          for (let j = 0; j < s.count; j++) {
            const top = edges[j * 4 + 2]
            if (was > top || p.y < top || p.x < edges[j * 4] || p.x > edges[j * 4 + 1]) continue
            if (p.state === 0 && p.vy > 70) {
              // first touch: one small bounce
              p.y = top
              p.vy *= -rand(0.25, 0.45)
              p.vx *= 0.6
              p.state = 1
            } else {
              // second touch: come to rest on the edge and glow for a while
              p.y = top - p.r * 0.6
              p.vx = p.vy = 0
              p.state = 2
              p.on = s.els[j]
              p.ox = p.x - edges[j * 4]
              p.life = rand(1.6, 3.2)
            }
            break
          }
        }
        // sparks in front of a card burn out quickly, so they never rain down over its text
        for (let j = 0; j < s.count; j++) {
          const k = j * 4
          if (p.y > edges[k + 2] + 4 && p.y < edges[k + 3] && p.x > edges[k] && p.x < edges[k + 1]) {
            p.life -= dt * 4
            break
          }
        }
      } else {
        // ride along if the element underneath moved; fall if it has gone
        const k = s.els.indexOf(p.on!) * 4
        if (k < 0 || p.ox > edges[k + 1] - edges[k]) p.state = 1
        else {
          p.x = edges[k] + p.ox
          p.y = edges[k + 2] - p.r * 0.6
        }
        alpha = Math.min(1, p.life / 0.7) * (0.72 + 0.28 * Math.sin(t * 7 + p.seed))
        const f = clamp(((p.x - x0) * dx + (p.y - y0) * dy) / path, 0, 1)
        if (swipe && Math.hypot(p.x - x0 - f * dx, p.y - y0 - f * dy) < 14) {
          // the cursor swept through resting dust: kick it back into the air
          p.state = 1
          p.vx = pointer.vx * 0.3 + rand(-50, 50)
          p.vy = -rand(90, 240)
          p.life = rand(0.8, 1.3)
        }
      }
      if (p.life <= 0 || p.y > h + 8 || p.x < -8 || p.x > w + 8) {
        sparks[i] = sparks[sparks.length - 1]
        sparks.pop()
        pool.push(p)
        continue
      }
      // A short streak along the velocity. The 0.1 keeps a resting spark's
      // zero-length line from being dropped, so it still draws as a dot.
      ctx.strokeStyle = colors[p.c % colors.length]
      ctx.beginPath()
      ctx.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      ctx.lineTo(p.x + 0.1, p.y)
      ctx.globalAlpha = alpha * 0.2
      ctx.lineWidth = p.r * 5
      ctx.stroke()
      ctx.globalAlpha = alpha
      ctx.lineWidth = p.r * 2
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    return sparks.length > 0
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
