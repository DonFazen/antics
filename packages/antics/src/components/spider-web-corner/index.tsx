import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpiderWebCornerProps extends AnticProps {
  /** The card (or anything with a corner). */
  children: ReactNode
  /** Which corner the web hangs in. */
  corner?: 'top-left' | 'top-right'
  /** How far the web reaches along both edges, in px. Default 130. */
  size?: number
  /** Thread colour. */
  color?: string
  /** Colour of the dew. */
  dewColor?: string
  /** Size of the dew beads. 0 keeps the web dry. Default 1. */
  dew?: number
  /** Spider colour. */
  spiderColor?: string
  /** How fast the spider spins and mends. Default 1. */
  speed?: number
  /** Called when the last thread is torn off. */
  onClear?: () => void
  className?: string
  style?: CSSProperties
}

interface Node {
  /** Where it belongs. */
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
  pinned: boolean
}
interface Link {
  a: number
  b: number
  rest: number
  ring: boolean
  on: boolean
  bead: number
  /** How far it has been pushed; too far and it snaps. */
  strain: number
}
interface Drop {
  x: number
  y: number
  vy: number
  r: number
}

const SPOKES = 7
const RINGS = 6
const REACH = 26 // canvas reach
const BELOW = 90
const { sin, cos, min, max, hypot, PI } = Math

/**
 * A spider spins a web across the corner of your card and hangs it with dew.
 * Push the cursor through it: the threads stick, stretch and snap, and the
 * torn ends dangle. Leave it alone and the spider comes out to mend it.
 */
export function SpiderWebCorner({
  children,
  corner = 'top-right',
  size = 130,
  color = '#e3e9f5',
  dewColor = '#bfe6ff',
  dew = 1,
  spiderColor = '#8d76bd',
  speed = 1,
  onClear,
  className,
  style,
  ...schedule
}: SpiderWebCornerProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    key: '',
    nodes: [] as Node[],
    links: [] as Link[],
    drops: [] as Drop[],
    x: 0,
    y: 0,
    dir: 0,
    /** Which way its legs are in the walk. */
    step: 0,
    out: 0,
    /** Seconds since the web was last touched. */
    calm: 9,
    qx: -1e4,
    qy: 0,
    timer: 0,
  }).current

  const build = (cx: number, cy: number, side: number, whole: boolean) => {
    s.nodes = [{ hx: cx, hy: cy, x: cx, y: cy, vx: 0, vy: 0, pinned: true }]
    s.links = []
    const at = (i: number, j: number) => (j ? 1 + i * RINGS + j - 1 : 0)
    const link = (a: number, b: number, ring: boolean) => {
      const A = s.nodes[a]
      const B = s.nodes[b]
      s.links.push({ a, b, ring, rest: hypot(A.hx - B.hx, A.hy - B.hy), on: whole, bead: 0, strain: 0 })
    }
    for (let i = 0; i < SPOKES; i++) {
      const edge = i === 0 || i === SPOKES - 1
      const a = (i / (SPOKES - 1)) * (PI / 2)
      const reach = size * (edge ? 1 : 0.84 + 0.07 * sin(i * 2.6))
      for (let j = 1; j <= RINGS; j++) {
        const r = reach * (j / RINGS) ** 1.12
        const x = cx + side * cos(a) * r
        const y = cy + sin(a) * r
        s.nodes.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, pinned: edge })
      }
    }
    // spun in this order: every spoke from the corner out, then rings back and forth
    for (let i = 0; i < SPOKES; i++) for (let j = 1; j <= RINGS; j++) link(at(i, j - 1), at(i, j), false)
    for (let j = RINGS; j > 0; j--) {
      for (let k = 0; k < SPOKES - 1; k++) {
        const i = j % 2 ? SPOKES - 2 - k : k
        link(at(i, j), at(i + 1, j), true)
      }
    }
    s.x = cx
    s.y = cy
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const side = corner === 'top-right' ? -1 : 1
    const cx = side < 0 ? w - REACH : REACH
    const cy = REACH
    const key = `${w}|${size}|${corner}`
    if (s.key !== key) {
      build(cx, cy, side, reduced || s.key !== '')
      s.key = key
    }
    const { nodes, links, drops } = s
    ctx.clearRect(0, 0, w, h)

    /* the cursor: threads stick to it and are carried along */
    const { x: px, y: py } = pointer
    const mx = s.qx < -1e3 ? 0 : px - s.qx
    const my = s.qx < -1e3 ? 0 : py - s.qy
    const len = mx * mx + my * my
    const had = links.some((l) => l.on)
    const pushed: Link[] = []
    if (pointer.inside && len > 0.01) {
      for (const l of links) {
        const a = nodes[l.a]
        const b = nodes[l.b]
        if (!l.on) continue
        for (const u of [0.15, 0.5, 0.85]) {
          const x = a.x + (b.x - a.x) * u
          const y = a.y + (b.y - a.y) * u
          const k = clamp(((x - s.qx) * mx + (y - s.qy) * my) / len, 0, 1)
          if (hypot(x - s.qx - mx * k, y - s.qy - my * k) > 5 + l.rest * 0.12) continue
          pushed.push(l)
          l.strain += Math.sqrt(len)
          for (const [n, share] of [
            [a, 1 - u],
            [b, u],
          ] as const) {
            if (n.pinned || reduced) continue
            n.x += mx * share * 0.8
            n.y += my * share * 0.8
            n.vx = clamp((mx * 0.4) / (dt || 1), -300, 300)
            n.vy = clamp((my * 0.4) / (dt || 1), -300, 300)
          }
          break
        }
      }
    }
    const touched = pushed.length > 0
    s.qx = pointer.inside ? px : -1e4
    s.qy = py
    s.calm = touched ? 0 : s.calm + dt

    const snap = (l: Link) => {
      l.on = false
      l.strain = 0
      if (l.bead > 0.2 && drops.length < 60) drops.push({ x: (nodes[l.a].x + nodes[l.b].x) / 2, y: (nodes[l.a].y + nodes[l.b].y) / 2, vy: 0, r: l.bead * 3 * dew })
      l.bead = 0
    }

    // a thread gives a little, then it snaps
    const give = 12 + size * 0.09
    for (const l of links) {
      if (l.strain > give) snap(l)
      l.strain *= Math.exp(-2 * dt)
    }

    let busy = 0
    if (reduced) {
      for (const l of links) l.bead = 1
      if (touched) {
        clearTimeout(s.timer)
        s.timer = window.setTimeout(() => {
          for (const l of s.links) l.on = true
          wake()
        }, 2500)
      }
    } else {
      const held = new Uint8Array(nodes.length)
      for (const l of links) {
        if (l.on) {
          held[l.a]++
          held[l.b]++
        }
      }
      const pullHome = 90
      nodes.forEach((n, i) => {
        if (n.pinned || !held[i]) return
        // a whole web keeps its shape; a torn one hangs
        const whole = min(1, (held[i] + 0.4) / 3) ** 3
        n.vx += (n.hx - n.x) * pullHome * whole * dt
        n.vy += ((n.hy - n.y) * pullHome * whole + 1100 * (1 - whole)) * dt
        const drag = Math.exp(-3.4 * dt)
        n.vx *= drag
        n.vy *= drag
        n.x += n.vx * dt
        n.y += n.vy * dt
        busy = max(busy, hypot(n.vx, n.vy))
      })
      for (let pass = 0; pass < 3; pass++) {
        for (const l of links) {
          if (!l.on) continue
          const a = nodes[l.a]
          const b = nodes[l.b]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = hypot(dx, dy) || 1
          if (!pass && d > l.rest * 2 + 20) {
            snap(l)
            continue
          }
          if (d <= l.rest) continue
          const pull = ((d - l.rest) / d) * 0.42
          const share = a.pinned ? 0 : b.pinned ? 2 : 1
          a.x += dx * pull * share * 0.5
          a.y += dy * pull * share * 0.5
          b.x -= dx * pull * (b.pinned ? 0 : 2 - share) * 0.5
          b.y -= dy * pull * (b.pinned ? 0 : 2 - share) * 0.5
        }
      }
      for (const l of links) if (l.on && nodes[l.a].y > h && nodes[l.b].y > h) snap(l)
      for (const l of links) {
        if (l.on && l.ring && l.bead < 1) {
          l.bead = min(1, l.bead + dt * 0.7)
          busy = 99
        }
      }

      /* the spider: out to the first gap, mend it, on to the next */
      const gap = links.find((l) => !l.on)
      const mend = gap && s.calm > 1.1
      const to = mend ? nodes[gap.b] : nodes[0]
      const from = mend ? nodes[gap.a] : nodes[0]
      const tx = (to.hx + from.hx) / 2
      const ty = (to.hy + from.hy) / 2
      const d = hypot(tx - s.x, ty - s.y)
      const pace = (s.calm < 1.1 ? 700 : 520) * max(0.1, speed) * dt
      if (d > 1) {
        const turn = Math.atan2(ty - s.y, tx - s.x) - s.dir
        s.dir += (turn - Math.round(turn / TAU) * TAU) * min(1, dt * 14)
        s.x += ((tx - s.x) / d) * min(d, pace)
        s.y += ((ty - s.y) / d) * min(d, pace)
        s.step += dt * 34
      }
      if (mend && d <= pace + 1) {
        for (const i of [gap.a, gap.b]) {
          const n = nodes[i]
          if (held[i] || n.pinned) continue
          n.x = s.x
          n.y = s.y
          n.vx = n.vy = 0
        }
        gap.on = true
      }
      const show = mend || d > 3 ? 1 : 0
      s.out += (show - s.out) * min(1, dt * 8)
      if (gap || d > 1 || s.out > 0.02) busy = 99
    }
    if (had && !links.some((l) => l.on)) onClear?.()

    /* threads: spokes straight, rings sagging in towards the corner */
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (const l of links) {
      if (!l.on) continue
      const a = nodes[l.a]
      const b = nodes[l.b]
      ctx.moveTo(a.x, a.y)
      const [mx, my] = middle(l, a, b, cx, cy)
      ctx.quadraticCurveTo(mx, my, b.x, b.y)
    }
    ctx.strokeStyle = 'rgba(40,50,80,.35)'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.85
    ctx.lineWidth = 1.05
    ctx.stroke()
    ctx.globalAlpha = 1

    /* dew: little lenses, dark on top and bright below */
    const bead = (x: number, y: number, r: number) => {
      if (r < 0.4) return
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.globalAlpha = 0.8
      ctx.fillStyle = dewColor
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.36, 0, TAU)
      ctx.fillStyle = '#fff'
      ctx.fill()
    }
    links.forEach((l, i) => {
      if (!l.on || !l.ring || !dew) return
      const a = nodes[l.a]
      const b = nodes[l.b]
      const [mx, my] = middle(l, a, b, cx, cy)
      const n = l.rest > 17 ? 3 : 1
      for (let k = 1; k <= n; k++) {
        const u = k / (n + 1)
        const v = 1 - u
        bead(v * v * a.x + 2 * u * v * mx + u * u * b.x, v * v * a.y + 2 * u * v * my + u * u * b.y + 1, l.bead * dew * (1.3 + 1.3 * Math.abs(sin(i * 5.1 + k * 2.3))))
      }
    })
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i]
      p.vy += 900 * dt
      p.y += p.vy * dt
      if (p.y > h || reduced) {
        drops.splice(i, 1)
        continue
      }
      ctx.globalAlpha = clamp((h - p.y) / 30, 0, 1)
      bead(p.x, p.y, p.r)
    }
    ctx.globalAlpha = 1

    if (s.out > 0.03) spider(ctx, s.x, s.y, s.dir, s.step, (size / 130) * s.out, spiderColor)
    return !reduced && (busy > 2 || drops.length > 0 || s.calm < 1.2)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(
    () => () => {
      clearTimeout(s.timer)
      s.key = ''
      s.drops.length = 0
    },
    [enabled],
  )

  return (
    <AnticHost canvasRef={ref} bleed={[REACH, REACH, BELOW, REACH]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** Control point of a thread's curve. */
function middle(l: Link, a: Node, b: Node, cx: number, cy: number) {
  const x = (a.x + b.x) / 2
  const y = (a.y + b.y) / 2
  const k = l.ring ? 0.2 : 0
  return [x + (cx - x) * k, y + (cy - y) * k]
}

/** Seen from above, walking towards `dir`. */
function spider(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, step: number, k: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(dir)
  ctx.scale(k * 1.15, k * 1.15)
  ctx.beginPath()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = 0.55 + i * 0.62 + sin(step + i * PI + (side > 0 ? 0 : PI)) * 0.16
      ctx.moveTo(3, 0)
      ctx.lineTo(3 + cos(a) * 9, side * sin(a) * 10)
      ctx.lineTo(3 + cos(a * 1.12) * 17, side * sin(a) * 15)
    }
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(10,6,24,.8)'
  ctx.lineWidth = 3.4
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.7
  ctx.stroke()
  for (const [bx, r] of [
    [-6, 7.6],
    [4.5, 4.8],
  ]) {
    ctx.beginPath()
    ctx.arc(bx, 0, r, 0, TAU)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = 'rgba(10,6,24,.6)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(bx - 1, -r * 0.35, r * 0.4, 0, TAU)
    ctx.fillStyle = 'rgba(255,255,255,.35)'
    ctx.fill()
  }
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(7.4, -2, 1.5, 0, TAU)
  ctx.arc(7.4, 2, 1.5, 0, TAU)
  ctx.fill()
  ctx.restore()
}
