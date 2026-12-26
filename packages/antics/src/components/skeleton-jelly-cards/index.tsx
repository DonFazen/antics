import { Children, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SkeletonJellyCardsProps extends AnticProps {
  /** Which cards have their data: one flag for all, or one per card. */
  ready?: boolean | readonly boolean[]
  /** The real cards, in order. */
  children?: ReactNode
  /** Placeholders to show if there are fewer children. Default 3. */
  count?: number
  /** Height of a placeholder in px. Default 78. */
  cardHeight?: number
  /** Space between cards in px. Default 12. */
  gap?: number
  /** Colours of the jelly, in turn. */
  colors?: readonly string[]
  /** How soft the jelly is. Default 1. */
  wobble?: number
  /** Accessible name of the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

const COLORS = ['#ff6fa3', '#8f7bff', '#35c4b5']
const COLS = 9
const ROWS = 4
const N = COLS * ROWS
const PAD = 38 // canvas reach around the list
const { abs, min, max, hypot } = Math

/** The nodes round the edge, in order. */
const EDGE: number[] = []
for (let c = 0; c < COLS; c++) EDGE.push(c)
for (let r = 1; r < ROWS; r++) EDGE.push(r * COLS + COLS - 1)
for (let c = COLS - 2; c >= 0; c--) EDGE.push((ROWS - 1) * COLS + c)
for (let r = ROWS - 2; r > 0; r--) EDGE.push(r * COLS)

interface Jelly {
  /** Offset of every node from its place, and its speed. */
  x: Float32Array
  y: Float32Array
  vx: Float32Array
  vy: Float32Array
  /** Seconds since its card arrived, or -1. */
  gone: number
}

interface LoaderProps {
  draw: (frame: Frame, out: number) => boolean
  /** A press at canvas x, y. Return true if it landed on the toy. */
  press: (x: number, y: number) => boolean
  poke: () => void
  done: boolean
  /** Seconds the canvas plays on over the finished content. */
  tail: number
  play: boolean
  label: string
  value: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/** The box and canvas. The children are always there; the progressbar lies beside them so it never hides real content from a screen reader. */
function Loader({ draw, press, poke, done, tail, play, label, value, className, style, children }: LoaderProps) {
  const host = useRef<HTMLDivElement | null>(null)
  const [gone, setGone] = useState(done)
  const live = !done || !gone
  const out = useRef(0)
  const { ref, wake } = useAnticCanvas((f) => {
    out.current = done ? out.current + f.dt : 0
    f.ctx.clearRect(0, 0, f.w, f.h)
    if (done && (f.reduced || out.current > tail)) {
      setGone(true)
      return false
    }
    return draw(f, out.current)
  }, live)
  useEffect(() => {
    if (!done) setGone(false)
  }, [done])

  const latest = useRef(press)
  latest.current = press
  const on = play && !done
  useEffect(() => {
    const el = host.current
    if (!el || !on) return
    let mine = false
    const down = (e: PointerEvent) => {
      const box = ref.current!.getBoundingClientRect()
      mine = !e.button && latest.current(e.clientX - box.left, e.clientY - box.top)
      if (mine) wake()
    }
    // only a press on the toy itself keeps the page from scrolling
    const touch = (e: TouchEvent) => mine && e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('touchstart', touch, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('touchstart', touch)
    }
  }, [on])

  useEffect(() => {
    // jelly feels the page scroll under it
    if (!live) return
    window.addEventListener('scroll', wake, { capture: true, passive: true })
    return () => window.removeEventListener('scroll', wake, { capture: true })
  }, [live])

  return (
    <div ref={host} data-antic="" className={className} style={{ position: 'relative', ...style }}>
      {children}
      {!done && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(value * 100)}
          tabIndex={play ? 0 : undefined}
          onKeyDown={(e: KeyboardEvent) => {
            if (e.key !== ' ' && e.key !== 'Enter') return
            e.preventDefault()
            poke()
            wake()
          }}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 16 }}
        />
      )}
      {live && (
        <canvas
          ref={ref}
          aria-hidden="true"
          style={{ position: 'absolute', top: -PAD, left: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)`, pointerEvents: 'none', zIndex: 1 }}
        />
      )}
    </div>
  )
}


/**
 * Skeleton cards made of jelly: a small sprung net per card, so they can be
 * stretched and prodded and wobble as you scroll. Each bursts as its data lands.
 */
export function SkeletonJellyCards({
  ready = false,
  children,
  count = 3,
  cardHeight = 78,
  gap = 12,
  colors = COLORS,
  wobble = 1,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SkeletonJellyCardsProps) {
  const enabled = useEnabled(schedule)
  const cards = Children.toArray(children)
  const total = typeof ready === 'object' ? ready.length : cards.length
  const n = max(1, total, ready === true ? 0 : Math.round(count))
  const here = (i: number) => (typeof ready === 'object' ? !!ready[i] : ready)
  const got = Array.from({ length: n }, (_, i) => here(i)).filter(Boolean).length
  const slots = useRef<(HTMLDivElement | null)[]>([])
  const s = useRef({ list: [] as Jelly[], held: -1, node: 0, gx: 0, gy: 0, top: NaN, px: 0, py: 0, drops: [] as (number | string)[][] }).current

  const draw = ({ ctx, canvas, dt, pointer, reduced }: Frame) => {
    s.list.length = min(s.list.length, n)
    while (s.list.length < n) {
      const make = () => new Float32Array(N)
      s.list.push({ x: make(), y: make(), vx: make(), vy: make(), gone: here(s.list.length) ? 9 : -1 })
    }
    if (!pointer.down) s.held = -1
    // how far the page has scrolled since the last frame
    const top = canvas.getBoundingClientRect().top
    const slid = Number.isNaN(s.top) || reduced ? 0 : clamp(top - s.top, -60, 60)
    s.top = top
    let busy = s.drops.length > 0 || s.held >= 0 || slid !== 0

    // the held one last, so it is drawn over its neighbours
    const order = s.list.map((_, i) => i).sort((a, b) => +(a === s.held) - +(b === s.held))
    order.forEach((i) => {
      const j = s.list[i]
      const el = slots.current[i]
      if (!el) return
      const X0 = PAD
      const Y0 = PAD + el.offsetTop
      const W = el.offsetWidth
      const H = j.gone < 0 ? el.offsetHeight : cardHeight
      const rx = (k: number) => X0 + 2 + ((W - 4) * (k % COLS)) / (COLS - 1)
      const ry = (k: number) => Y0 + 2 + ((H - 4) * ((k / COLS) | 0)) / (ROWS - 1)
      if (!here(i)) j.gone = -1
      else if (j.gone < 0) {
        j.gone = 0
        if (s.held === i) s.held = -1
        for (let k = 0; k < (reduced ? 0 : 26) && s.drops.length < 90; k++) {
          const m = Math.floor(rand(0, N))
          s.drops.push([rx(m) + rand(-14, 14), ry(m), rand(-190, 190), rand(-260, 30), rand(2.5, 7), colors[i % colors.length] || COLORS[0]])
        }
      }
      if (j.gone >= 0) {
        j.gone += dt
        if (j.gone > 0.3 || reduced) return
        busy = true
      }
      const { x, y, vx, vy } = j
      const held = s.held === i
      const tug = () => {
        if (!held) return
        // stretched as far as the canvas reaches, and no further
        const tx = clamp(pointer.x + s.gx - rx(s.node), -PAD - 4, PAD + 4)
        const ty = clamp(clamp(pointer.y + s.gy, 8, canvas.clientHeight - 8) - ry(s.node), -70, 70)
        x[s.node] = tx
        y[s.node] = ty
        vx[s.node] = vy[s.node] = 0
        if (reduced) {
          for (let k = 0; k < N; k++) {
            const f = max(0, 1 - hypot(rx(k) - rx(s.node), ry(k) - ry(s.node)) / 130)
            x[k] = tx * f
            y[k] = ty * f
          }
        }
      }
      if (reduced) {
        x.fill(0)
        y.fill(0)
        tug()
      } else {
        const soft = max(0.05, wobble)
        const steps = 5
        const q = dt / steps
        const drag = Math.exp(-q * (4.6 / (0.4 + soft * 0.6)))
        const mx = pointer.x - s.px
        const my = pointer.y - s.py
        const prod = enabled && s.held < 0 && pointer.inside && hypot(mx, my) < 150
        for (let k = 0; k < N; k++) {
          // rows further down trail further behind the scroll
          y[k] -= slid * (0.18 + 0.14 * ((k / COLS) | 0)) * min(1.4, soft)
        }
        for (let t = 0; t < steps; t++) {
          for (let k = 0; k < N; k++) {
            const c = k % COLS
            const l = c ? k - 1 : k
            const r = c < COLS - 1 ? k + 1 : k
            const u = k >= COLS ? k - COLS : k
            const d = k < N - COLS ? k + COLS : k
            const pull = 2100
            const home = 210 / soft
            vx[k] = (vx[k] + ((x[l] + x[r] + x[u] + x[d] - 4 * x[k]) * pull - x[k] * home) * q) * drag
            vy[k] = (vy[k] + ((y[l] + y[r] + y[u] + y[d] - 4 * y[k]) * pull - y[k] * home) * q) * drag
          }
          for (let k = 0; k < N; k++) {
            x[k] += vx[k] * q
            y[k] += vy[k] * q
          }
          tug()
          if (prod) {
            const cx = s.px + (mx * (t + 1)) / steps
            const cy = s.py + (my * (t + 1)) / steps
            for (let k = 0; k < N; k++) {
              const ex = rx(k) + x[k] - cx
              const ey = ry(k) + y[k] - cy
              const d = hypot(ex, ey) || 1
              if (d < 34) {
                vx[k] += (ex / d) * (34 - d) * 7 * soft
                vy[k] += (ey / d) * (34 - d) * 7 * soft
              }
            }
          }
        }
        let max2 = 0
        for (let k = 0; k < N; k++) max2 = max(max2, abs(x[k]) + abs(y[k]) + (abs(vx[k]) + abs(vy[k])) * 0.05)
        if (max2 > 0.25) busy = true
        else for (const a of [x, y, vx, vy]) a.fill(0)
      }

      /* paint */
      const fade = j.gone < 0 ? 1 : 1 - j.gone / 0.3
      const at = (u: number, v: number): [number, number] => {
        // a point on the card, moved with the net around it
        const c = clamp(u, 0, 1) * (COLS - 1)
        const r = clamp(v, 0, 1) * (ROWS - 1)
        const a = min(COLS - 2, c | 0)
        const b = min(ROWS - 2, r | 0)
        const k = b * COLS + a
        const f = c - a
        const g = r - b
        const mix = (m: Float32Array) => (m[k] * (1 - f) + m[k + 1] * f) * (1 - g) + (m[k + COLS] * (1 - f) + m[k + COLS + 1] * f) * g
        return [X0 + 2 + u * (W - 4) + mix(x), Y0 + 2 + v * (H - 4) + mix(y)]
      }
      const shape = (inset: number) => {
        ctx.beginPath()
        const cx = X0 + W / 2
        const cy = Y0 + H / 2
        const pt = (e: number): [number, number] => {
          const k = EDGE[(e + EDGE.length) % EDGE.length]
          const corner = (k % COLS) % (COLS - 1) === 0 && (k < COLS || k >= N - COLS)
          const px = rx(k)
          const py = ry(k)
          const ix = corner ? 4 : 0
          return [px + x[k] + Math.sign(cx - px) * (inset + ix), py + y[k] + Math.sign(cy - py) * (inset + ix)]
        }
        for (let e = 0; e < EDGE.length; e++) {
          const [ax, ay] = pt(e)
          const [bx, by] = pt(e + 1)
          if (!e) {
            const [zx, zy] = pt(-1)
            ctx.moveTo((zx + ax) / 2, (zy + ay) / 2)
          }
          ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2)
        }
        ctx.closePath()
      }
      const hue = colors[i % colors.length] || COLORS[0]
      shape(0)
      ctx.globalAlpha = 0.62 * fade
      ctx.fillStyle = hue
      ctx.fill()
      ctx.globalAlpha = fade
      const g = ctx.createLinearGradient(0, Y0, 0, Y0 + H)
      g.addColorStop(0, 'rgba(255,255,255,.42)')
      g.addColorStop(0.28, 'rgba(255,255,255,.05)')
      g.addColorStop(0.75, 'rgba(0,0,40,.02)')
      g.addColorStop(1, 'rgba(0,0,40,.3)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = hue
      ctx.lineWidth = 2
      ctx.stroke()
      /* a picture and three lines of text, set in the jelly */
      const bar = (u: number, v: number, u2: number, size: number) => {
        ctx.beginPath()
        for (let k = 0; k < 9; k++) ctx.lineTo(...at(u + ((u2 - u) * k) / 8, v))
        ctx.lineWidth = size
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.strokeStyle = '#fff'
        ctx.stroke()
      }
      ctx.globalAlpha = 0.34 * fade
      const pic = (H * 0.27) / W
      const u0 = 0.05 + pic
      const text = u0 + pic + 0.06
      bar(u0 - pic * 0.35, 0.5, u0 + pic * 0.35, H * 0.44)
      bar(text, 0.3, text + (0.93 - text) * 0.55, H * 0.13)
      bar(text, 0.53, 0.93, H * 0.09)
      bar(text, 0.73, text + (0.93 - text) * 0.72, H * 0.09)
      /* wet shine */
      ctx.globalAlpha = 0.8 * fade
      bar(0.045, 0.085, 0.3, 3.5)
      bar(0.335, 0.085, 0.36, 3.5)
      ctx.globalAlpha = 0.25 * fade
      bar(0.5, 0.94, 0.95, 2.5)
    })
    s.px = pointer.x
    s.py = pointer.y

    /* drops of jelly from the ones that burst */
    s.drops = s.drops.filter((d) => {
      const p = d as number[]
      p[3] += 900 * dt
      p[0] += p[2] * dt
      p[1] += p[3] * dt
      p[4] -= dt * 7
      if (p[4] < 0.6) return false
      ctx.globalAlpha = min(1, p[4] / 3) * 0.85
      ctx.fillStyle = d[5] as string
      ctx.beginPath()
      ctx.arc(p[0], p[1], p[4], 0, TAU)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.6)'
      ctx.beginPath()
      ctx.arc(p[0] - p[4] * 0.3, p[1] - p[4] * 0.35, p[4] * 0.25, 0, TAU)
      ctx.fill()
      return true
    })
    ctx.globalAlpha = 1
    return !reduced && (busy || got === n)
  }

  const press = (px: number, py: number) => {
    for (let i = 0; i < n; i++) {
      const el = slots.current[i]
      const j = s.list[i]
      if (!el || !j || j.gone >= 0) continue
      const x = px - PAD
      const y = py - PAD - el.offsetTop
      if (x < -4 || y < -4 || x > el.offsetWidth + 4 || y > el.offsetHeight + 4) continue
      const c = clamp(Math.round((x / el.offsetWidth) * (COLS - 1)), 0, COLS - 1)
      const r = clamp(Math.round((y / el.offsetHeight) * (ROWS - 1)), 0, ROWS - 1)
      const k = r * COLS + c
      s.held = i
      s.node = k
      s.gx = 2 + ((el.offsetWidth - 4) * c) / (COLS - 1) + j.x[k] - x
      s.gy = 2 + ((el.offsetHeight - 4) * r) / (ROWS - 1) + j.y[k] - y
      return true
    }
    return false
  }
  const poke = () => {
    for (const j of s.list) for (let k = 0; k < N; k++) j.vy[k] += 260 + 160 * Math.sin(k)
  }

  return (
    <Loader draw={draw} press={press} poke={poke} done={got === n} tail={0.9} play={enabled} label={label} value={got / n} className={className} style={style}>
      <div style={{ display: 'flex', flexDirection: 'column', gap }}>
        {Array.from({ length: n }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              slots.current[i] = el
            }}
            style={here(i) ? undefined : { height: cardHeight, userSelect: 'none', WebkitUserSelect: 'none', cursor: enabled ? 'grab' : undefined }}
          >
            {here(i) && cards[i]}
          </div>
        ))}
      </div>
    </Loader>
  )
}
