import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface BonsaiPruneWidgetProps extends AnticProps {
  /** The card or sidebar the bonsai stands on. */
  children: ReactNode
  /** Height of the tree in px. Default 180. */
  size?: number
  /** Where the pot stands, 0 left to 1 right. Default 0.78. */
  at?: number
  /** Leaf colour. Default `"#4f9a4e"`. */
  leafColor?: string
  /** Bark colour. Default `"#7a5638"`. */
  barkColor?: string
  /** Pot colour. Default `"#3f7f96"`. */
  potColor?: string
  /** Blossom colour. Default `"#ffb3c8"`. */
  blossomColor?: string
  /** Seconds between new shoots, 0 to stop them. Default 1.5. */
  regrow?: number
  /** Count of things done. Each step up makes the tree burst into new growth. */
  work?: number
  /** Called when a piece is cut off, with how many shoots went with it. */
  onSnip?: (shoots: number) => void
  className?: string
  style?: CSSProperties
}

interface Shoot {
  up: number // the shoot it grows from, -1 for the root
  a: number // direction, in radians
  len: number // as a share of the tree's height
  w: number // thickness
  leaf: number // size of its leaves, 0 for bare wood
  g: number // grown, 0..1
  bloom: number // 0 for none
  x: number
  y: number
  alive: boolean
}
interface Piece { list: number[][]; x: number; y: number; vx: number; vy: number; a: number; va: number; age: number }
interface Leaf { x: number; y: number; vx: number; vy: number; a: number; age: number; pink: boolean }

const { abs, cos, exp, hypot, max, min, sin, PI } = Math
const TOP = 235
const SIDE = 50
const MAX = 46
const POT = 0.17 // height of the pot, as a share of the tree's
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/** The tree you start with: from, direction, length, thickness, leaves. */
const START = [
  [-1, -1.05, 0.13, 0.09, 0], [0, -2.05, 0.14, 0.074, 0], [1, -1.75, 0.12, 0.058, 0], [2, -1.0, 0.12, 0.046, 0], [3, -1.45, 0.1, 0.032, 0.115], [4, -1.9, 0.07, 0.02, 0.12],
  [1, -2.75, 0.13, 0.036, 0], [6, -3.05, 0.11, 0.026, 0.105], [7, -2.9, 0.1, 0.016, 0.115], [7, -2.1, 0.07, 0.014, 0.095],
  [2, -0.2, 0.15, 0.034, 0], [10, -0.02, 0.12, 0.024, 0.105], [11, -0.3, 0.09, 0.016, 0.11], [11, -1.0, 0.07, 0.014, 0.095],
  [4, -2.7, 0.11, 0.018, 0.105], [4, -0.5, 0.1, 0.018, 0.1],
]

/**
 * A bonsai in a glazed pot. Press on a branch, or slice across the tree, and
 * whatever you cut drops off in a shower of leaves. New shoots come from
 * wherever you left off, so after a while the shape is yours.
 */
export function BonsaiPruneWidget({
  children,
  size = 180,
  at = 0.78,
  leafColor = '#4f9a4e',
  barkColor = '#7a5638',
  potColor = '#3f7f96',
  blossomColor = '#ffb3c8',
  regrow = 1.5,
  work = 0,
  onSnip,
  className,
  style,
  ...schedule
}: BonsaiPruneWidgetProps) {
  const enabled = useEnabled(schedule)
  const S = size
  const s = useRef({
    tree: START.map(([up, a, len, w, leaf]) => ({ up, a, len, w, leaf, g: 1, bloom: 0, x: 0, y: 0, alive: true })) as Shoot[],
    pieces: [] as Piece[],
    leaves: [] as Leaf[],
    next: 1.5,
    burst: 0,
    sway: 0,
    vsway: 0,
    was: false,
    px: 0,
    py: 0,
    cutting: false,
    work,
    x: 0,
    cursor: '',
  }).current

  /** The shoot under the point, thinnest first. The foot of the trunk is off limits. */
  const hit = (x: number, y: number) => {
    let best = -1
    s.tree.forEach((n, i) => {
      if (!n.alive || i < 2 || n.g < 0.2) return
      const u = s.tree[n.up]
      const dx = n.x - u.x
      const dy = n.y - u.y
      const k = clamp(((x - u.x) * dx + (y - u.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
      const wood = hypot(u.x + dx * k - x, u.y + dy * k - y) < max(6, n.w * S * 0.6)
      if (wood || hypot((n.x - x) * 0.8, n.y - y) < n.leaf * S * n.g) best = i
    })
    return best
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const { tree } = s
    s.x = lerp(SIDE + S * 0.3, w - SIDE - S * 0.3, clamp(at, 0, 1))
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    if (pressed) s.cutting = over >= 0 || abs(px - s.x) < S * 0.7
    if (!pointer.down) s.cutting = false

    /* cut: whatever grows from there comes off in one piece */
    const snip = (i: number) => {
      const gone = [i]
      for (let j = i + 1; j < tree.length; j++) if (tree[j].alive && gone.includes(tree[j].up)) gone.push(j)
      const root = tree[tree[i].up]
      s.pieces.push({
        list: gone.map((j) => {
          const n = tree[j]
          const u = tree[n.up]
          return [u.x - root.x, u.y - root.y, n.x - root.x, n.y - root.y, n.w * n.g, n.leaf * n.g, n.bloom * n.g]
        }),
        x: root.x,
        y: root.y,
        vx: rand(-30, 30) + clamp(pointer.vx * 0.12, -90, 90),
        vy: -60,
        a: 0,
        va: rand(-2, 2),
        age: 0,
      })
      for (const j of gone) {
        const n = tree[j]
        n.alive = false
        if (n.leaf && !reduced) for (let k = 0; k < 4 && s.leaves.length < 90; k++) s.leaves.push({ x: n.x + rand(-12, 12), y: n.y + rand(-8, 8), vx: rand(-110, 110), vy: rand(-130, 20), a: rand(0, TAU), age: rand(0, 0.5), pink: n.bloom > 0 && k > 1 })
      }
      s.vsway += clamp(gone.length * 0.6, 0, 5) * (root.x > s.x ? -1 : 1)
      s.next = max(s.next, 1.2)
      onSnip?.(gone.length)
    }
    if (s.cutting) {
      // walk along the move, so a fast slice misses nothing
      const n = pressed ? 1 : Math.ceil(hypot(px - s.px, py - s.py) / 5)
      for (let i = 1; i <= n; i++) {
        const j = hit(lerp(s.px, px, pressed ? 1 : i / n), lerp(s.py, py, pressed ? 1 : i / n))
        if (j >= 0) snip(j)
      }
    }
    s.px = px
    s.py = py

    /* new shoots, from the tips and from the cuts */
    if (work > s.work) s.burst += 5 * (work - s.work)
    s.work = work
    const alive = tree.filter((n) => n.alive).length
    if (s.burst && alive >= MAX - 4) s.burst = 0
    s.next -= dt
    const due = regrow > 0 && s.next <= 0 && alive < 26
    if (due || s.burst > 0) {
      const tips = tree.map((n, i) => ({ n, i, kids: tree.filter((q) => q.alive && q.up === i).length })).filter(({ n, i, kids }) => n.alive && i > 0 && n.g > 0.6 && kids < (n.w > 0.028 ? 3 : 2) && n.y > TOP - S * 1.12 && abs(n.x - s.x) < S * 0.5)
      // cuts heal first, then the ends of branches
      tips.sort((a, b) => a.kids - b.kids + rand(-0.8, 0.8))
      for (const { n, i } of tips.slice(0, s.burst ? 3 : 1)) {
        const out = n.x < s.x ? -2.7 : -0.45
        const thin = clamp(n.w * 0.72, 0.012, 0.06)
        const shoot: Shoot = { up: i, a: lerp(n.a, out, 0.35) + rand(-0.55, 0.55), len: rand(0.07, 0.12), w: thin, leaf: thin < 0.034 ? rand(0.085, 0.115) : 0, g: reduced ? 1 : 0, bloom: s.burst || Math.random() < 0.2 ? rand(0.7, 1) : 0, x: 0, y: 0, alive: true }
        const free = tree.findIndex((q, j) => j > i && !q.alive && !tree.some((o) => o.alive && o.up === j))
        if (free > 0) tree[free] = shoot
        else tree.push(shoot)
        s.burst = max(0, s.burst - 1)
      }
      s.next = max(0.05, regrow)
      if (!tips.length) s.burst = 0
    }

    /* a breath of wind when the cursor goes by */
    if (hypot(px - s.x, py - TOP + S * 0.5) < S) s.vsway += clamp(pointer.vx, -900, 900) * 0.006 * dt
    s.vsway += (-s.sway * 60 - s.vsway * 3.2) * dt
    s.sway = reduced ? 0 : clamp(s.sway + s.vsway * dt, -0.5, 0.5)
    let growing = false
    tree.forEach((n) => {
      if (!n.alive) return
      if (n.g < 1) {
        growing = true
        n.g = min(1, n.g + dt * 1.6)
      }
      const u = n.up < 0 ? { x: s.x - S * 0.03, y: TOP - S * POT } : tree[n.up]
      const lean = s.sway * clamp((TOP - u.y) / S, 0.1, 1) * 0.5
      const g = n.g * (2 - n.g)
      n.x = u.x + cos(n.a + lean) * n.len * S * g
      n.y = u.y + sin(n.a + lean) * n.len * S * g
    })

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const bark = (list: number[][]) => {
      for (const [k, c] of [[1, mix(barkColor, '#1d0f08', 40)], [0.62, barkColor], [0.22, mix(barkColor, '#fff', 25)]] as const) {
        ctx.strokeStyle = c
        for (const [x0, y0, x1, y1, thick] of list) {
          ctx.lineWidth = max(1.2, thick * S) * k
          ctx.beginPath()
          ctx.moveTo(x0 - (1 - k) * 1.5, y0)
          ctx.lineTo(x1 - (1 - k) * 1.5, y1)
          ctx.stroke()
        }
      }
    }
    const foliage = (list: number[][]) => {
      // three passes make one soft cloud out of many
      for (const [dy, k, c] of [[0.18, 1, mix(leafColor, '#08210f', 45)], [0, 0.94, leafColor], [-0.24, 0.62, mix(leafColor, '#f2ff9e', 30)]] as const) {
        ctx.fillStyle = c
        for (const [, , x, y, , leaf] of list) {
          const r = leaf * S * k
          if (r < 1) continue
          for (const [ox, oy, q] of [[-0.75, 0.12, 0.68], [0, -0.12, 0.85], [0.75, 0.12, 0.66]]) dot(ctx, x + ox * r, y + (oy + dy) * r, r * q, r * q * 0.72)
        }
      }
      for (const [, , x, y, , leaf, bloom] of list) {
        if (bloom <= 0) continue
        for (const [ox, oy] of [[-0.6, -0.1], [0.25, -0.45], [0.65, 0.15]]) blossom(ctx, x + ox * leaf * S, y + oy * leaf * S, bloom * S * 0.02, blossomColor)
      }
    }

    /* pot */
    const pw = S * 0.52
    const ph = S * POT
    const left = s.x - pw / 2
    ctx.fillStyle = mix(potColor, '#000', 45)
    ctx.fillRect(left + pw * 0.13, TOP - 5, pw * 0.14, 5)
    ctx.fillRect(left + pw * 0.73, TOP - 5, pw * 0.14, 5)
    const glaze = ctx.createLinearGradient(left, 0, left + pw, 0)
    glaze.addColorStop(0, mix(potColor, '#000', 30))
    glaze.addColorStop(0.3, mix(potColor, '#fff', 28))
    glaze.addColorStop(0.5, potColor)
    glaze.addColorStop(1, mix(potColor, '#000', 42))
    ctx.fillStyle = '#3b2a1c'
    dot(ctx, s.x, TOP - ph, pw * 0.44, ph * 0.2)
    ctx.fillStyle = mix(leafColor, '#c9d66a', 30)
    dot(ctx, s.x - pw * 0.16, TOP - ph - 1, pw * 0.22, ph * 0.2)
    dot(ctx, s.x + pw * 0.2, TOP - ph, pw * 0.16, ph * 0.15)
    ctx.fillStyle = glaze
    ctx.beginPath()
    ctx.moveTo(left + pw * 0.03, TOP - ph * 0.8)
    ctx.lineTo(left + pw * 0.97, TOP - ph * 0.8)
    ctx.quadraticCurveTo(left + pw * 0.95, TOP - 3, left + pw * 0.84, TOP - 3)
    ctx.lineTo(left + pw * 0.16, TOP - 3)
    ctx.quadraticCurveTo(left + pw * 0.05, TOP - 3, left + pw * 0.03, TOP - ph * 0.8)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(left - 1, TOP - ph, pw + 2, ph * 0.25, 3)
    ctx.fill()

    const live = tree.filter((n) => n.alive).map((n) => {
      const u = n.up < 0 ? { x: s.x - S * 0.03, y: TOP - ph } : tree[n.up]
      return [u.x, u.y, n.x, n.y, n.w * (0.4 + n.g * 0.6), n.leaf * n.g, n.bloom * n.g]
    })
    bark(live)
    foliage(live)

    s.pieces = s.pieces.filter((p) => {
      p.age += dt
      if (reduced) return false
      const low = max(...p.list.map((l) => l[2] * sin(p.a) + l[3] * cos(p.a) + l[5] * S * 0.5))
      if (p.y + low < TOP || p.vy < 0) {
        p.vy += 1100 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.a += p.va * dt
      } else if (p.vy) {
        p.vy = p.va = 0
        p.age = max(p.age, 0.3)
      }
      ctx.save()
      ctx.globalAlpha = clamp((1.6 - p.age) * 2, 0, 1)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      bark(p.list)
      foliage(p.list)
      ctx.restore()
      return p.age < 1.6
    })
    s.leaves = s.leaves.filter((l) => {
      l.age += dt
      l.vx *= exp(-1.8 * dt)
      l.vy = lerp(l.vy, 62, min(1, dt * 2.4))
      if (l.y < TOP - 2) {
        l.x += (l.vx + sin(l.age * 5 + l.a) * 38) * dt
        l.y += l.vy * dt
      }
      ctx.save()
      ctx.globalAlpha = clamp((3 - l.age) * 1.5, 0, 1)
      ctx.translate(l.x, l.y)
      ctx.rotate(l.a + l.age * 2.5)
      ctx.fillStyle = l.pink ? blossomColor : l.a > PI ? leafColor : mix(leafColor, '#f2ff9e', 30)
      dot(ctx, 0, 0, S * 0.024, S * 0.012)
      ctx.restore()
      return l.age < 3
    })

    const cur = over >= 0 || s.cutting ? 'crosshair' : ''
    if (cur !== s.cursor) document.documentElement.style.cursor = s.cursor = cur
    const wait = regrow > 0 && alive < 26
    if (reduced || (!growing && !wait && !s.burst && !s.pieces.length && !s.leaves.length && abs(s.sway) + abs(s.vsway) < 0.004)) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = p.clientX - r.left
      const y = p.clientY - r.top
      if (hit(x, y) >= 0 || (abs(x - s.x) < S * 0.6 && y > TOP - S * 1.2 && y < TOP)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fill()
}

function blossom(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  for (let i = 0; i < 5; i++) dot(ctx, x + cos(i * 1.257) * r, y + sin(i * 1.257) * r, r * 0.8, r * 0.8)
  ctx.fillStyle = '#ffe08a'
  dot(ctx, x, y, r * 0.55, r * 0.55)
}
