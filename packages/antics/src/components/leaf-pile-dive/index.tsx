import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  AnticHost,
  HeightMap,
  TAU,
  clamp,
  pick,
  rand,
  useAnticCanvas,
  useEnabled,
  type AnticProps,
  type Frame,
} from '../../core'
import { isCovered } from '../../core/press'

export interface LeafPileDiveProps extends AnticProps {
  /** The container whose bottom corner the leaves pile up in. */
  children: ReactNode
  /** Leaves in the pile. Default 120, at most 200. */
  count?: number
  /** How deep the pile gets in its corner, in px. Default 46. */
  depth?: number
  /** Which bottom corner the pile leans into. Default `"right"`. */
  corner?: 'left' | 'right'
  /** Leaves drifting down per second while the pile fills (a quarter of that once it is full). 0 lets a full pile sleep. Default 5. */
  drift?: number
  /** Leaf colours. Default autumn reds, oranges and yellows. */
  colors?: readonly string[]
  className?: string
  style?: CSSProperties
}

interface Leaf {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  /** Angle it lies at once it has landed. */
  lie: number
  /** Tumble phase: how edge-on the leaf is seen. */
  tum: number
  len: number
  fall: number
  phase: number
  color: string
  /** Stacking order in the pile; LOOSE while airborne. */
  z: number
  rest: boolean
  alpha: number
  /** Fading out of the bottom of the pile, about to fall again. */
  out: boolean
  /** How much further it may still slide downhill, in px, so a settled heap really is still. */
  slip: number
}

const TOP = 96 // canvas reach above the container, so leaves can fly up out of it
const MAX = 200
const LOOSE = 1e9
const SLIP = 140
const EDGE = 10 // about a leaf's length, so none are cut off at the sides
const AUTUMN = ['#e4572e', '#f29e38', '#c9412a', '#f3c13a', '#a8522a', '#d9772b'] as const
/** Squared distance from a leaf to the line a-b. */
const nearPath = (l: Leaf, ax: number, ay: number, bx: number, by: number) => {
  const ex = bx - ax
  const ey = by - ay
  const u = clamp(((l.x - ax) * ex + (l.y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1)
  return (l.x - ax - ex * u) ** 2 + (l.y - ay - ey * u) ** 2
}
const byZ = (a: Leaf, b: Leaf) => a.z - b.z
const make = (colors: readonly string[]): Leaf => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  rot: rand(0, TAU),
  vr: rand(-2, 2),
  lie: 0,
  tum: rand(0, TAU),
  len: rand(6, 9.5),
  fall: rand(45, 90),
  phase: rand(0, TAU),
  color: pick(colors),
  z: LOOSE,
  rest: false,
  alpha: 0,
  out: false,
  slip: SLIP,
})

/**
 * Leaves drift down inside whatever you wrap and heap up in a bottom corner.
 * Sweep the cursor through the heap to burst it apart; press on it and drag to
 * rake the leaves back together.
 */
export function LeafPileDive({
  children,
  count = 120,
  depth = 46,
  corner = 'right',
  drift = 5,
  colors = AUTUMN,
  className,
  style,
  ...schedule
}: LeafPileDiveProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    map: null as HeightMap | null,
    leaves: [] as Leaf[],
    seq: 0,
    spawn: 0,
    px: 0,
    py: 0,
    rake: false,
    wasDown: false,
    still: false,
  }).current

  /** Is this canvas point on the heap (so a press there starts raking)? */
  const onPile = (x: number, y: number, w: number, h: number) => {
    const m = s.map
    if (!m || x < 0 || x > w || y > h + 4) return false
    return m.at(x) > 3 && y > h - 16 - m.at(x)
  }

  /** Put a leaf at the top, ready to fall. More of them fall near the chosen corner. */
  const drop = (l: Leaf, w: number) => {
    const u = Math.random()
    const far = (Math.random() < 0.25 ? u : 1 - Math.sqrt(u)) * (w - EDGE * 2)
    l.x = corner === 'left' ? EDGE + far : w - EDGE - far
    l.y = 10
    l.vx = 0
    l.vy = l.fall
    l.z = LOOSE
    l.rest = l.out = false
    l.alpha = 0
    return l
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 24) return
    const n = clamp(count | 0, 1, MAX)
    const cols = Math.max(2, Math.ceil(w / 4) + 1)
    if (!s.map || s.map.h.length !== cols) s.map = new HeightMap(w)
    const map = s.map
    const leaves = s.leaves
    const floor = h - 4
    const cap = depth * 1.9 // only a heap raked together gets anywhere near this
    // one leaf's share of the heap, so `count` leaves build a wedge `depth` high
    const amt = (depth * 0.57 * cols) / (3 * n)
    s.still = reduced

    /* first frame: most of the heap is already there (all of it under reduced motion) */
    let snap = reduced
    if (!leaves.length) {
      snap = true
      for (let i = reduced ? n : Math.round(n * 0.7); i > 0; i--) {
        const l = drop(make(colors), w)
        l.lie = rand(-0.6, 0.6) + (i & 1 ? Math.PI : 0)
        l.rot = l.lie
        l.rest = true
        l.alpha = 1
        l.z = ++s.seq
        leaves.push(l)
      }
    }

    const px = pointer.x
    const py = pointer.y
    const speed = Math.hypot(pointer.vx, pointer.vy)
    const pdx = clamp(px - s.px, -30, 30)
    // the stretch the cursor covered since the last frame (a far jump is a new arrival, not a stroke)
    const jump = Math.hypot(px - s.px, py - s.py)
    const bx = jump < 500 ? s.px : px
    const by = jump < 500 ? s.py : py
    // a fast pass is over in a frame or two, so it has to throw more leaves per frame
    const chance = clamp(jump / 70, dt * 16, 0.65)
    s.px = px
    s.py = py
    if (pointer.down && !s.wasDown) s.rake = !reduced && onPile(px, py, w, h)
    if (!pointer.down) s.rake = false
    s.wasDown = pointer.down
    const dive = !reduced && !pointer.down && speed > 140
    const k = snap ? 1 : Math.min(1, dt * 12)
    let moving = false
    let dirty = false

    /* resting leaves, bottom to top: each sits on the ones below it */
    map.h.fill(0)
    for (let i = 0; i < leaves.length; i++) {
      const l = leaves[i]
      if (!l.rest) continue
      if (l.out) {
        moving = true
        l.alpha -= dt * 3
        if (l.alpha <= 0) {
          drop(l, w)
          dirty = true
          continue
        }
      }
      const dx = l.x - px
      const dy = l.y - py
      const d2 = dx * dx + dy * dy
      if (s.rake && d2 < 1300 && pdx) {
        // the rake carries it along and it ends up on top
        l.x += pdx
        l.z = ++s.seq
        l.slip = SLIP
        dirty = true
      } else if (dive && Math.random() < chance && nearPath(l, px, py, bx, by) < 900) {
        // the cursor dives through: fling it up and away
        const d = Math.sqrt(d2) + 1
        l.rest = l.out = false
        l.alpha = 1
        l.z = LOOSE
        l.vx = clamp((dx / d) * rand(40, 180) + pointer.vx * 0.35, -520, 520)
        l.vy = -rand(170, 400) * clamp(speed / 500, 0.6, 1.5)
        l.vr = rand(-11, 11)
        dirty = true
        continue
      }
      l.x = clamp(l.x, EDGE, w - EDGE)
      const here = map.at(l.x)
      if (!snap && l.slip > 0) {
        // too steep to stay put: slide downhill
        // the container's sides hold leaves up, so there is nowhere to go past them
        const run = (l.fall * 2 - 40) * dt // each at its own pace, so a pile crumbles rather than walks
        const lo = l.x - 9 < EDGE ? here : map.at(l.x - 9)
        const hi = l.x + 9 > w - EDGE ? here : map.at(l.x + 9)
        if (here - Math.min(lo, hi) > 6) {
          l.x = clamp(l.x + (lo < hi ? -run : run), EDGE, w - EDGE)
          l.slip -= run
          moving = true
        }
      }
      const ty = floor - here - 2
      l.y += (ty - l.y) * k
      l.rot += (l.lie - l.rot) * k * 0.6
      if (Math.abs(ty - l.y) > 0.4) moving = true
      map.add(l.x, amt, cap)
    }

    if (!reduced) {
      /* new leaves, and old ones leaving the bottom of a full heap to fall again */
      const full = leaves.length >= n
      s.spawn = Math.min(1, s.spawn + dt * drift * (full ? 0.25 : 1))
      if (s.spawn >= 1) {
        const l = leaves[0]
        if (!full) {
          s.spawn = 0
          leaves.push(drop(make(colors), w))
        } else if (l.rest && !l.out) {
          s.spawn = 0
          l.out = true
        }
      }

      /* airborne leaves flutter down and land on the heap */
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i]
        if (l.rest) continue
        moving = true
        l.alpha = Math.min(1, l.alpha + dt * 3)
        const sway = Math.sin(t * 2.2 + l.phase)
        if (dive) {
          // a passing cursor bats them aside
          const dx = l.x - px
          const dy = l.y - py
          const d2 = dx * dx + dy * dy
          if (d2 < 1600) {
            const push = (700 * dt) / (Math.sqrt(d2) + 1)
            l.vx += dx * push
            l.vy += dy * push
          }
        }
        // light and draggy: thrown speed dies fast, then it sinks at its own pace
        l.vx -= l.vx * 3 * dt
        l.vy += (l.fall - l.vy) * 3 * dt
        l.x += (l.vx + sway * 26) * dt
        l.y += l.vy * dt
        if (l.y < 14 && l.vy < 0) l.vy *= 0.7 // ease off before the top of the canvas
        l.vr -= l.vr * 1.5 * dt
        l.rot += (l.vr + sway * 1.4) * dt
        l.tum += (1.5 + Math.abs(l.vr)) * dt
        if (l.x < EDGE || l.x > w - EDGE) {
          l.x = clamp(l.x, EDGE, w - EDGE)
          l.vx *= -0.4
        }
        if (l.vy > 0 && l.y >= floor - map.at(l.x) - 2) {
          l.rest = true
          l.z = ++s.seq
          l.slip = SLIP
          l.lie = Math.round(l.rot / Math.PI) * Math.PI + rand(-0.6, 0.6)
          map.add(l.x, amt, cap)
          dirty = true
        }
      }
    }
    if (dirty) leaves.sort(byZ)

    /* paint, bottom of the heap first, airborne leaves last */
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(64,30,10,.4)'
    for (let i = 0; i < leaves.length; i++) {
      const l = leaves[i]
      const c = Math.cos(l.rot) * l.len
      const sn = Math.sin(l.rot) * l.len
      const wide = 0.3 + 0.65 * Math.abs(Math.cos(l.tum))
      // belly of the leaf sits nearer the stem
      const bx = l.x - c * 0.3
      const by = l.y - sn * 0.3
      ctx.globalAlpha = clamp(l.alpha, 0, 1)
      ctx.fillStyle = l.color
      ctx.beginPath()
      ctx.moveTo(l.x - c, l.y - sn)
      ctx.quadraticCurveTo(bx + sn * wide, by - c * wide, l.x + c, l.y + sn)
      ctx.quadraticCurveTo(bx - sn * wide, by + c * wide, l.x - c, l.y - sn)
      ctx.fill()
      // stem and midrib, stroked together with the outline
      ctx.moveTo(l.x - c * 1.4, l.y - sn * 1.4)
      ctx.lineTo(l.x + c * 0.55, l.y + sn * 0.55)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    return !reduced && (moving || drift > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // Stop a rake from selecting text or scrolling, but only when the press lands
  // on leaves and not on a control underneath them.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      const el = e.target
      if (!c || !p || s.still) return
      if (el instanceof Element && el.closest('a,button,input,select,textarea,label,[tabindex]')) return
      const r = c.getBoundingClientRect()
      if (onPile(p.clientX - r.left, p.clientY - r.top, r.width, r.height)) e.preventDefault()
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
