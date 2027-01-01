import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface LaundryLineFlapProps extends AnticProps {
  /** The element the line is strung under. */
  children?: ReactNode
  /** Pieces of washing. Fewer are hung when there is no room. Default 5. */
  count?: number
  /** Size of a shirt in px. Default 78. */
  size?: number
  /** Strength of the breeze, 0 (still air) to 3. Default 1. */
  breeze?: number
  /** Cloth colours, used in turn. */
  clothColors?: string[]
  /** Colour of the line. Default `"#d9dfea"`. */
  lineColor?: string
  /** Colour of the pegs. Default `"#e8b96a"`. */
  pegColor?: string
  className?: string
  style?: CSSProperties
}

/** x, y, previous x, previous y */
type Pt = [number, number, number, number]
interface Cloth {
  p: Pt[]
  kind: number
  tint: number
  /** Place along the line, 0..1. */
  at: number
  /** Which of the two pegs still hold. */
  peg: [boolean, boolean]
  /** Seconds until a clean one is hung, once it has fallen away. */
  gone: number
}

const { min, max, hypot, sin, floor, abs } = Math
const C = 5 // cloth grid is C x C
const N = 18 // points on the line
const SIDE = 50
const TINTS = ['#ff7a7a', '#5cb8ff', '#ffd166', '#7bdcb5', '#b79cff']
/** Outlines in cloth space, and bands of a second shade `[from, to]`. */
const KINDS: { w: number; h: number; o: number[]; b: number[] }[] = [
  { w: 1, h: 1.05, o: [0.2, 0, 0.38, 0, 0.44, 0.08, 0.56, 0.08, 0.62, 0, 0.8, 0, 1, 0.24, 0.86, 0.38, 0.78, 0.3, 0.78, 1, 0.22, 1, 0.22, 0.3, 0.14, 0.38, 0, 0.24], b: [0.42, 0.5, 0.56, 0.64] },
  { w: 0.55, h: 0.95, o: [0.18, 0, 0.72, 0, 0.7, 0.55, 1, 0.76, 0.98, 0.95, 0.8, 1, 0.55, 0.98, 0.18, 0.72], b: [0, 0.1, 0.84, 1] },
  { w: 0.85, h: 1.2, o: [0, 0, 1, 0, 1, 1, 0, 1], b: [0.1, 0.14, 0.76, 0.8, 0.84, 0.92] },
  { w: 0.8, h: 0.8, o: [0.1, 0, 0.9, 0, 1, 0.95, 0.56, 1, 0.5, 0.42, 0.44, 1, 0, 0.95], b: [0, 0.1] },
  { w: 0.9, h: 1.25, o: [0.24, 0, 0.36, 0, 0.42, 0.12, 0.58, 0.12, 0.64, 0, 0.76, 0, 0.72, 0.36, 1, 1, 0, 1, 0.28, 0.36], b: [0.34, 0.4, 0.9, 0.95] },
]

/**
 * A washing line under your navbar, with cloth that really hangs and flaps.
 * Pluck the line and everything bounces. Tug a piece and it comes off its pegs;
 * drop it back on the line to hang it up, or let it go and a clean one is hung.
 */
export function LaundryLineFlap({
  children,
  count = 5,
  size = 78,
  breeze = 1,
  clothColors = TINTS,
  lineColor = '#d9dfea',
  pegColor = '#e8b96a',
  className,
  style,
  ...schedule
}: LaundryLineFlapProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    line: [] as Pt[],
    cloths: [] as Cloth[],
    pegs: [] as { x: number; y: number; vx: number; vy: number; a: number }[],
    key: '',
    /** What the pointer holds: a point of the line or of a cloth. */
    held: null as Pt | null,
    cloth: null as Cloth | null,
    was: false,
    t: 0,
    next: 0,
    calm: 0,
  }).current

  const spot = (u: number): [number, number, number, number] => {
    const f = clamp(u, 0, 1) * (N - 1)
    const i = min(N - 2, floor(f))
    const [a, b] = [s.line[i], s.line[i + 1]]
    const k = f - i
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, i, k]
  }
  const wide = (c: Cloth) => KINDS[c.kind].w * size
  /** Where peg 0 or 1 of a cloth sits along the line. */
  const seat = (c: Cloth, side: number) => c.at + ((side - 0.5) * 0.5 * wide(c)) / ((s.line[N - 1][0] - s.line[0][0]) || 1)
  const hang = (c: Cloth) => {
    const [x, y] = spot(c.at)
    const k = KINDS[c.kind]
    c.peg = [true, true]
    c.p = Array.from({ length: C * C }, (_, i) => {
      const px = x + ((i % C) / (C - 1) - 0.5) * k.w * size
      const py = y + (floor(i / C) / (C - 1)) * k.h * size
      return [px, py, px, py]
    })
  }

  const nearest = (x: number, y: number) => {
    let best = 16
    let pt: Pt | null = null
    let cloth: Cloth | null = null
    for (const c of s.cloths) {
      if (c.gone) continue
      for (const q of c.p) {
        const d = hypot(q[0] - x, q[1] - y) - size * 0.05
        if (d < best) [best, pt, cloth] = [d, q, c]
      }
    }
    if (!pt) {
      for (let i = 1; i < N - 1; i++) {
        const q = s.line[i]
        const d = hypot(q[0] - x, q[1] - y)
        if (q && d < best) [best, pt] = [d, q]
      }
    }
    return { pt, cloth }
  }

  /** Pull two points towards distance `d`; `wa` and `wb` are how much each gives. */
  const tie = (a: Pt, b: Pt, d: number, wa = 0.5, wb = 0.5, slack = false) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const l = hypot(dx, dy) || 0.01
    if (slack && l < d) return
    const e = (l - d) / l
    a[0] += dx * e * wa
    a[1] += dy * e * wa
    b[0] -= dx * e * wb
    b[1] -= dy * e * wb
  }
  const pop = (c: Cloth, side: number, x: number, y: number) => {
    c.peg[side] = false
    s.pegs.push({ x, y, vx: rand(-120, 120), vy: rand(-320, -160), a: rand(0, 6) })
  }

  const step = (q: number, px: number, py: number, wind: number) => {
    s.t += q
    const g = 1500 * q * q
    const fly = (p: Pt, drag: number, ax: number) => {
      const vx = clamp((p[0] - p[2]) * drag, -14, 14)
      const vy = clamp((p[1] - p[3]) * drag, -14, 14)
      p[2] = p[0]
      p[3] = p[1]
      p[0] += vx + ax * q * q
      p[1] += vy + g
    }
    for (let i = 1; i < N - 1; i++) fly(s.line[i], 0.992, 0)
    for (const c of s.cloths) {
      if (c.gone) continue
      for (const [i, p] of c.p.entries()) {
        const row = floor(i / C)
        const gust = 0.55 + 0.45 * sin(s.t * 0.7 + p[0] * 0.004) + 0.5 * sin(s.t * 5.2 - p[0] * 0.03 + row * 0.7)
        fly(p, 0.985, wind * gust * 620 * (0.3 + row * 0.25))
      }
    }
    const link = (s.line[N - 1][0] - s.line[0][0]) / (N - 1)
    const give = s.held && !s.cloth ? 1.1 : 1.012 // the line stretches while you pull on it
    for (let it = 0; it < 7; it++) {
      if (s.held) {
        s.held[0] += (px - s.held[0]) * 0.8
        s.held[1] += (py - s.held[1]) * 0.8
      }
      for (let k = 0; k < 4 * (N - 1); k++) {
        const i = k % (N - 1)
        tie(s.line[i], s.line[i + 1], link * give, i ? 0.5 : 0, i === N - 2 ? 0 : 0.5, true)
      }
      for (const c of s.cloths) {
        if (c.gone) continue
        const k = KINDS[c.kind]
        const dx = (k.w * size) / (C - 1)
        const dy = (k.h * size) / (C - 1)
        for (let i = 0; i < C * C; i++) {
          const x = i % C
          if (x < C - 1) tie(c.p[i], c.p[i + 1], dx)
          if (i + C < C * C) tie(c.p[i], c.p[i + C], dy)
          if (x < C - 1 && i + C < C * C) {
            tie(c.p[i], c.p[i + C + 1], hypot(dx, dy), 0.25, 0.25)
            tie(c.p[i + 1], c.p[i + C], hypot(dx, dy), 0.25, 0.25)
          }
        }
        for (const side of [0, 1]) {
          if (!c.peg[side]) continue
          const p = c.p[1 + side * 2]
          const [x, y, i, f] = spot(seat(c, side))
          const ex = p[0] - x
          const ey = p[1] - y
          if (c === s.cloth && it === 6 && hypot(ex, ey) > size * 0.16) {
            pop(c, side, x, y)
            continue
          }
          p[0] -= ex * 0.75
          p[1] -= ey * 0.75
          if (i > 0) {
            s.line[i][0] += ex * 0.2 * (1 - f)
            s.line[i][1] += ey * 0.2 * (1 - f)
          }
          if (i < N - 2) {
            s.line[i + 1][0] += ex * 0.2 * f
            s.line[i + 1][1] += ey * 0.2 * f
          }
        }
      }
    }
  }

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    if (w <= SIDE * 2) return false // not laid out yet
    const top = h - size * 1.25 - 190
    const span = w - SIDE * 2
    const key = [w, size, count].join()
    if (key !== s.key) {
      s.key = key
      s.line = Array.from({ length: N }, (_, i) => {
        const x = SIDE + 6 + ((span - 12) * i) / (N - 1)
        const y = top + 12 + sin((i / (N - 1)) * Math.PI) * 12
        return [x, y, x, y]
      })
      s.cloths = []
      s.held = s.cloth = null
      // hang as many as fit
      const some = Array.from({ length: count }, (_, i) => KINDS[i % 5].w * size + 14)
      while (some.length > 1 && some.reduce((a, b) => a + b, 0) > span - 16) some.pop()
      const gap = (span - some.reduce((a, b) => a + b, 0)) / (some.length + 1)
      let x = 0
      some.forEach((k, i) => {
        x += gap
        const c: Cloth = { p: [], kind: i % 5, tint: i, at: (x + k / 2) / span, peg: [true, true], gone: 0 }
        x += k
        hang(c)
        s.cloths.push(c)
      })
      s.next = some.length
      for (let i = 0; i < 160; i++) step(0.008, 0, 0, 0) // let it settle before anyone sees it
      s.calm = 0
    }

    if (p.down && !s.was) {
      const n = nearest(p.x, p.y)
      s.held = n.pt
      s.cloth = n.cloth
    }
    if (!p.down && s.held) {
      const c = s.cloth
      if (c && !(c.peg[0] && c.peg[1])) {
        // let go over the line: peg it back up
        const q = [c.p[1], c.p[3], s.held].find((o) => {
          const u = (o[0] - s.line[0][0]) / (span - 12)
          return u > 0 && u < 1 && abs(o[1] - spot(u)[1]) < size * 0.75
        })
        if (q) {
          const half = wide(c) / 2 / span
          c.at = clamp((q[0] - s.line[0][0]) / (span - 12), half, 1 - half)
          hang(c) // back up straight, however crumpled it was
        } else c.peg = [false, false]
      }
      s.held = s.cloth = null
    }
    s.was = p.down

    const n = reduced ? (s.held ? 2 : 0) : Math.max(1, Math.round(dt / 0.008))
    for (let i = 0; i < n; i++) step(0.008, clamp(p.x, 8, w - 8), clamp(p.y, top + 4, h - 20), reduced ? 0 : breeze)

    let speed = 0
    for (let i = 1; i < N - 1; i++) speed = max(speed, abs(s.line[i][1] - s.line[i][3]))
    for (const c of s.cloths) {
      if (c.gone) {
        c.gone -= reduced ? 9 : dt
        speed = 9
        if (c.gone <= 0) {
          c.gone = 0
          c.tint = s.next++
          hang(c)
        }
        continue
      }
      for (const q of c.p) speed = max(speed, abs(q[0] - q[2]) + abs(q[1] - q[3]))
      if (c !== s.cloth && !c.peg[0] && !c.peg[1] && (reduced || c.p.every((q) => q[1] > h))) c.gone = 0.7
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.fillStyle = '#8a92a3'
    for (const q of [s.line[0], s.line[N - 1]]) {
      ctx.beginPath()
      ctx.roundRect(q[0] - 3.5, top - 1, 7, 16, 3)
      ctx.fill()
    }
    ctx.strokeStyle = lineColor
    ctx.lineWidth = 2.6
    ctx.beginPath()
    for (const q of s.line) ctx.lineTo(q[0], q[1])
    ctx.stroke()
    for (const c of s.cloths) if (c !== s.cloth && !c.gone) paint(ctx, c, clothColors[c.tint % clothColors.length] ?? TINTS[0], size, h)
    if (s.cloth) paint(ctx, s.cloth, clothColors[s.cloth.tint % clothColors.length] ?? TINTS[0], size, 1e4)
    for (const c of s.cloths) {
      for (const side of [0, 1]) {
        if (!c.peg[side] || c.gone) continue
        const [x, y] = spot(seat(c, side))
        peg(ctx, x, y, 0, pegColor)
      }
    }
    s.pegs = s.pegs.filter((q) => {
      if (reduced) return false
      q.vy += 1300 * dt
      q.x += q.vx * dt
      q.y += q.vy * dt
      q.a += dt * 9
      peg(ctx, q.x, q.y, q.a, pegColor)
      return q.y < h
    })
    s.calm = speed < 0.05 ? s.calm + 1 : 0
    return !reduced && (breeze > 0 || !!s.held || s.pegs.length > 0 || s.calm < 20)
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : s.line.length > 0 && !!nearest(x, y).pt && 'grab'))

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, size * 1.25 + 190, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function peg(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.beginPath()
  ctx.roundRect(-3.5, -8, 7, 19, 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.fillStyle = 'rgba(70,35,0,.4)'
  ctx.fillRect(-0.7, -8, 1.4, 19)
  ctx.fillRect(-3.5, -1, 7, 2)
  ctx.restore()
}

function paint(ctx: CanvasRenderingContext2D, c: Cloth, color: string, size: number, h: number) {
  /** Cloth space to canvas, through the grid. */
  const at = (u: number, v: number): [number, number] => {
    const x = u * (C - 1)
    const y = v * (C - 1)
    const i = clamp(floor(x), 0, C - 2)
    const j = clamp(floor(y), 0, C - 2)
    const [fx, fy] = [x - i, y - j]
    const k = j * C + i
    const mix = (n: 0 | 1) => (c.p[k][n] * (1 - fx) + c.p[k + 1][n] * fx) * (1 - fy) + (c.p[k + C][n] * (1 - fx) + c.p[k + C + 1][n] * fx) * fy
    return [mix(0), mix(1)]
  }
  const { o, b } = KINDS[c.kind]
  ctx.save()
  ctx.globalAlpha = clamp((h - c.p[0][1]) / 40, 0, 1)
  ctx.beginPath()
  for (let i = 0; i < o.length; i += 2) {
    const j = (i + 2) % o.length
    for (let k = 0; k < 5; k++) ctx.lineTo(...at(o[i] + ((o[j] - o[i]) * k) / 5, o[i + 1] + ((o[j + 1] - o[i + 1]) * k) / 5))
  }
  ctx.closePath()
  ctx.fillStyle = ctx.strokeStyle = color
  ctx.lineWidth = size * 0.05
  ctx.stroke()
  ctx.fill()
  ctx.clip()
  const quad = (u0: number, v0: number, u1: number, v1: number) => {
    ctx.beginPath()
    for (let k = 0; k <= 4; k++) ctx.lineTo(...at(u0 + ((u1 - u0) * k) / 4, v0))
    for (let k = 4; k >= 0; k--) ctx.lineTo(...at(u0 + ((u1 - u0) * k) / 4, v1))
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)'
  for (let i = 0; i < b.length; i += 2) quad(-0.02, b[i], 1.02, b[i + 1])
  // folds: light where the cloth leans one way, shade where it leans the other
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 6; i++) {
      const [x0, y0] = at(i / 6, j / 6)
      const [x1, y1] = at((i + 1) / 6, j / 6)
      const [x2] = at(i / 6, (j + 1) / 6)
      const k = clamp((y1 - y0) / (abs(x1 - x0) + 4) + (x2 - x0) * 0.045 + sin(i * 2.1 + j * 0.35) * 0.35, -1, 1)
      ctx.fillStyle = k > 0 ? `rgba(20,15,60,${k * 0.24})` : `rgba(255,255,255,${-k * 0.26})`
      quad(i / 6, j / 6, (i + 1.04) / 6, (j + 1.04) / 6)
    }
  }
  ctx.restore()
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
