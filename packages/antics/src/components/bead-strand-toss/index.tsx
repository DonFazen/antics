import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface BeadStrandTossProps extends AnticProps {
  /** The area the beads are thrown across. */
  children: ReactNode
  /** Bead colours, one per strand. */
  colors?: string[]
  /** Width of a bead in px. Default 11. */
  beadSize?: number
  /** Beads in a strand. Default 24. */
  beads?: number
  /** Where the hook with the spare strands is, 0 to 1 across. Default 0.5. */
  hook?: number
  /** Most strands on the page at once. Default 9. */
  maxStrands?: number
  /** CSS selector, inside this area, of what strands can hang from. Default "[data-hang]". */
  targets?: string
  /** Called with the element a strand has caught on. */
  onCatch?: (element: Element) => void
  className?: string
  style?: CSSProperties
}

interface Strand {
  x: Float32Array
  y: Float32Array
  ox: Float32Array
  oy: Float32Array
  /** Which peg it hangs from, or -1. */
  peg: number
  /** Seconds before it can catch again. */
  free: number
  color: number
  /** The bead in the hand, or -1. */
  held: number
  still: number
  /** Fastest bead on the last frame, in px per step. */
  speed: number
  /** Where its peg was when last moved. */
  px: number
  py: number
}
interface Peg {
  x: number
  y: number
  el: Element | null
}

const { hypot, sin, cos, min, max, abs } = Math
const SPARE = 3 // hooks, each with a strand ready; pegs 0 to 2
const G = 1500
const STEP = 1 / 120
const COLORS = ['#8b3fd9', '#16a34a', '#f2b705']

/**
 * Party beads hang from a hook, ready to throw. Grab a strand and fling it:
 * it opens out in the air, drops over the corner of a card and swings there.
 * Pull it off again and throw it somewhere else.
 */
export function BeadStrandToss({
  children,
  colors = COLORS,
  beadSize = 11,
  beads = 24,
  hook = 0.5,
  maxStrands = 9,
  targets = '[data-hang]',
  onCatch,
  className,
  style,
  ...schedule
}: BeadStrandTossProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({ list: [] as Strand[], pegs: [] as Peg[], down: false, sx: 0, sy: 0, key: '', left: 0 }).current
  const gap = beadSize * 0.96
  const ring = (gap * beads) / TAU

  const find = (x: number, y: number) => {
    let best: [Strand, number] | null = null
    let near = 1e3
    for (const k of s.list) {
      // anywhere on or in a strand that is still on its hook will do
      const reach = k.peg >= 0 && k.peg < SPARE ? ring : beadSize * 0.5 + 11
      for (let i = 0; i < k.x.length; i++) {
        const d = hypot(k.x[i] - x, k.y[i] - y)
        if (d < reach && d < near) {
          near = d
          best = [k, i]
        }
      }
    }
    return best
  }

  const add = (slot: number) => {
    const peg = s.pegs[slot]
    const k: Strand = {
      x: new Float32Array(beads),
      y: new Float32Array(beads),
      ox: new Float32Array(beads),
      oy: new Float32Array(beads),
      peg: slot,
      free: 0,
      color: slot,
      held: -1,
      still: 0,
      speed: 9,
      px: 0,
      py: 0,
    }
    for (let i = 0; i < beads; i++) {
      // it starts bunched up round the hook and drops open
      const a = (i / beads) * TAU
      k.x[i] = k.ox[i] = peg.x + sin(a) * ring * 0.4
      k.y[i] = k.oy[i] = peg.y + ring * 0.4 - cos(a) * ring * 0.6
    }
    s.list.push(k)
  }

  /** Give the whole strand a speed. */
  const launch = (k: Strand, vx: number, vy: number, spread = 0.12) => {
    for (let i = 0; i < beads; i++) {
      k.ox[i] = k.x[i] - vx * STEP * rand(1 - spread, 1)
      k.oy[i] = k.y[i] - vy * STEP * rand(1 - spread, 1)
    }
    k.held = -1
    k.peg = -1
    k.free = 0.12
    k.still = 0
  }
  /** Toss a strand from the hook so that it comes down over a corner. */
  const toss = (k: Strand) => {
    // an empty corner if there is one
    const all = s.pegs.slice(SPARE)
    const open = all.filter((_, i) => !s.list.some((o) => o.peg === i + SPARE))
    const goal = (open.length ? open : all)[(rand() * (open.length || all.length)) | 0]
    if (!goal) return
    const T = 0.62
    const vx = (goal.x - s.pegs[k.peg].x) / T
    const vy = (goal.y - s.pegs[k.peg].y - ring * 0.9 - 0.5 * G * T * T) / T
    launch(k, vx, vy, 0)
    k.free = T * 0.8
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden for now
    const cr = canvas.getBoundingClientRect()
    const wide = ring * 1.3 + beadSize
    const mid = clamp(w * hook, wide * 1.5, w - wide * 1.5)
    s.pegs = [-1, 0, 1].map((i) => ({ x: mid + i * wide, y: 24, el: null }))
    for (const el of canvas.parentElement?.querySelectorAll(targets) ?? []) {
      const r = el.getBoundingClientRect()
      for (const x of [r.left + 9, r.right - 9]) s.pegs.push({ x: x - cr.left, y: r.top - cr.top + 5, el })
    }
    // start over when the beads themselves change, or the layout does
    const key = [beads, beadSize, w | 0, hook].join()
    if (key !== s.key) {
      s.key = key
      s.list = []
    }
    for (let i = 0; i < SPARE; i++) if (!s.list.some((k) => k.peg === i)) add(i)
    // the oldest one drops off when there are too many
    const loose = s.list.filter((k) => k.peg >= SPARE && k.held < 0)
    if (loose.length > maxStrands) loose[0].peg = -1

    const { x: px, y: py } = pointer
    if (pointer.down && !s.down) {
      const got = find(px, py)
      if (got) {
        got[0].held = got[1]
        got[0].still = 0
        // keep it on top
        s.list.push(...s.list.splice(s.list.indexOf(got[0]), 1))
        s.sx = px
        s.sy = py
      }
    } else if (!pointer.down && s.down) {
      const k = s.list.find((o) => o.held >= 0)
      if (k) {
        if (k.peg >= 0 && k.peg < SPARE && hypot(px - s.sx, py - s.sy) < 6) toss(k)
        else if (k.peg < 0) launch(k, clamp(pointer.vx, -1300, 1300), clamp(pointer.vy, -1300, 900))
        k.held = -1
      }
    }
    s.down = pointer.down

    let busy = false
    // leftover time is kept, so it runs at the same speed on every screen
    s.left = min(s.left + dt, 0.05)
    const steps = reduced ? 160 : (s.left / STEP) | 0
    s.left -= reduced ? 0 : steps * STEP
    for (const k of s.list) {
      const { x, y, ox, oy } = k
      const n = x.length
      if (k.still > 0.5 && k.held < 0) {
        const brushed = !reduced && hypot(pointer.vx, pointer.vy) > 60 && find(px, py)?.[0] === k
        // stays asleep while its corner stays where it was
        const p = s.pegs[k.peg]
        if (!brushed && p && abs(p.x - k.px) + abs(p.y - k.py) < 1) continue
        k.still = 0
      }
      busy = true
      k.px = s.pegs[k.peg]?.x ?? 0
      k.py = s.pegs[k.peg]?.y ?? 0
      for (let q = 0; q < steps; q++) {
        k.free -= STEP
        const p = s.pegs[k.peg]
        const damp = p ? (k.speed < 0.7 ? 0.94 : 0.986) : 0.998
        let cx = 0
        let cy = 0
        for (let i = 0; i < n; i++) {
          const vx = clamp((x[i] - ox[i]) * damp, -13, 13)
          const vy = clamp((y[i] - oy[i]) * damp, -13, 13)
          ox[i] = x[i]
          oy[i] = y[i]
          x[i] += vx
          y[i] += vy + G * STEP * STEP
          // the cursor pushes hanging strands about
          if (!reduced && p && k.held < 0 && hypot(x[i] - px, y[i] - py) < beadSize + 5) x[i] += clamp(pointer.vx, -800, 800) * STEP * 0.06
          cx += x[i] / n
          cy += y[i] / n
        }
        // beads have body: the loop tries to stay open, more so in the air
        const puff = p ? 0.012 : 0.09
        for (let i = 0; i < n; i++) {
          const d = hypot(x[i] - cx, y[i] - cy) || 1
          const e = ((ring - d) / d) * puff
          if (e > 0 || !p) {
            x[i] += (x[i] - cx) * e
            y[i] += (y[i] - cy) * e
          }
        }
        for (let it = 0; it < 12; it++) {
          if (k.held >= 0) {
            x[k.held] = px
            y[k.held] = py
          }
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n
            const dx = x[j] - x[i]
            const dy = y[j] - y[i]
            const d = hypot(dx, dy) || 1
            const e = ((d - gap) / d) * 0.5
            x[i] += dx * e
            y[i] += dy * e
            x[j] -= dx * e
            y[j] -= dy * e
          }
          if (p) {
            const reach = beadSize * 0.5 + 3.5
            for (let i = 0; i < n; i++) {
              const dx = x[i] - p.x
              const dy = y[i] - p.y
              const d = hypot(dx, dy) || 1
              if (d < reach) {
                x[i] = p.x + (dx / d) * reach
                y[i] = p.y + (dy / d) * reach
              }
            }
          }
        }
        if (p) {
          // pulled tight: it slips off its corner
          if (k.held >= 0 && hypot(px - p.x, py - p.y) > ring * 3.14 + 26) {
            k.peg = -1
            k.free = 0.25
          } else if (!inside(x, y, p.x, p.y)) k.peg = -1
        } else if (k.held < 0 && k.free <= 0) {
          for (let i = SPARE; i < s.pegs.length; i++) {
            const g = s.pegs[i]
            if (inside(x, y, g.x, g.y)) {
              k.peg = i
              if (g.el) onCatch?.(g.el)
              break
            }
          }
        }
      }
      let speed = 0
      for (let i = 0; i < n; i++) speed = max(speed, abs(x[i] - ox[i]) + abs(y[i] - oy[i]))
      k.speed = speed
      k.still = speed < 0.12 && k.peg >= 0 ? k.still + dt : 0
    }
    s.list = s.list.filter((k) => k.held >= 0 || k.peg >= 0 || min(...k.y) < h + 20)

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#7a4b2a'
    ctx.beginPath()
    ctx.roundRect(mid - wide * 1.4, 0, wide * 2.8, 15, [0, 0, 7, 7])
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.16)'
    ctx.fillRect(mid - wide * 1.4, 0, wide * 2.8, 3)
    ctx.strokeStyle = '#d9a441'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i < SPARE; i++) {
      ctx.moveTo(s.pegs[i].x, 9)
      ctx.lineTo(s.pegs[i].x, 24)
    }
    ctx.stroke()
    for (const k of s.list) paint(ctx, k, colors[k.color % colors.length] ?? COLORS[0], beadSize / 2)
    ctx.fillStyle = '#f0c869'
    ctx.beginPath()
    for (let i = 0; i < SPARE; i++) {
      ctx.moveTo(s.pegs[i].x + 5, 25)
      ctx.arc(s.pegs[i].x, 25, 5, 0, TAU)
    }
    ctx.fill()
    return reduced ? s.list.some((k) => k.held < 0 && k.peg < 0) : busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, find, enabled)

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Toss a strand of beads"
          onClick={() => {
            const k = s.list.find((o) => o.peg === 1)
            if (k) toss(k)
            wake()
          }}
          style={{ position: 'absolute', left: `calc(${hook * 100}% - 28px)`, top: 0, width: 56, height: 90, border: 0, background: 'none', pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}

/** Is the point inside the loop? */
function inside(x: Float32Array, y: Float32Array, px: number, py: number) {
  let odd = false
  for (let i = 0, j = x.length - 1; i < x.length; j = i++) {
    if (y[i] > py !== y[j] > py && px < ((x[j] - x[i]) * (py - y[i])) / (y[j] - y[i]) + x[i]) odd = !odd
  }
  return odd
}

function paint(ctx: CanvasRenderingContext2D, k: Strand, color: string, r: number) {
  const { x, y } = k
  const all = (dx: number, dy: number, size: number, fill: string) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    for (let i = 0; i < x.length; i++) {
      ctx.moveTo(x[i] + dx + size, y[i] + dy)
      ctx.arc(x[i] + dx, y[i] + dy, size, 0, TAU)
    }
    ctx.fill()
  }
  all(1, 2.5, r, 'rgba(0,0,0,.28)')
  all(0, 0, r, color)
  all(0, 0, r, 'rgba(0,0,0,.3)')
  all(-r * 0.1, -r * 0.14, r * 0.82, color)
  all(-r * 0.2, -r * 0.24, r * 0.5, 'rgba(255,255,255,.28)')
  all(-r * 0.32, -r * 0.36, r * 0.22, 'rgba(255,255,255,.95)')
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) window.removeEventListener(type, on)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
