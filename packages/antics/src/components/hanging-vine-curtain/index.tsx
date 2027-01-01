import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface HangingVineCurtainProps extends AnticProps {
  /** The navbar or card the vines hang from. */
  children: ReactNode
  /** Space between vines in px. Default 30. */
  spacing?: number
  /** Length of the longest vines in px. Default 190. */
  length?: number
  /** Leaf colours, used in turn. */
  leafColors?: string[]
  /** Flower colours, used in turn. */
  flowerColors?: string[]
  /** Size of the leaves and flowers, 1 is normal. Default 1. */
  scale?: number
  /** Seconds a vine must hang undisturbed before its flowers open. Default 1.5. */
  bloomAfter?: number
  /** Called when a vine is pulled off. */
  onSnap?: () => void
  className?: string
  style?: CSSProperties
}

interface Vine {
  x: Float32Array
  y: Float32Array
  ox: Float32Array
  oy: Float32Array
  /** Longest it gets, as a share of `length`. */
  k: number
  /** Points still hanging, and how far it has grown out, 0..1. */
  grown: number
  calm: number
  bloom: number
  seed: number
}
interface Petal { x: number; y: number; vx: number; vy: number; a: number; age: number; c: string }
interface Loose { x: number[]; y: number[]; ox: number[]; oy: number[]; seed: number; from: number }

const { abs, exp, hypot, max, min, round, sin, PI } = Math
const N = 12
const SIDE = 40
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`
const noise = (n: number) => abs(sin(n * 127.1) * 43758.5) % 1

/**
 * A curtain of leafy vines hangs from the bottom of a navbar. Push through it
 * and it parts and swings; left in peace it bursts into flower, and the next
 * push shakes the petals off. Grab a vine and pull hard and it comes away in
 * your hand, then grows back.
 */
export function HangingVineCurtain({
  children,
  spacing = 30,
  length = 190,
  leafColors = ['#4f9e58', '#74b84f', '#3b8a5c'],
  flowerColors = ['#ff9ec4', '#ffd76a', '#c9a2ff'],
  scale = 1,
  bloomAfter = 1.5,
  onSnap,
  className,
  style,
  ...schedule
}: HangingVineCurtainProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    vines: [] as Vine[],
    loose: [] as Loose[],
    petals: [] as Petal[],
    was: false,
    held: -1,
    hand: false, // holding one that has come away
    node: 0,
    px: -1e4,
    py: -1e4,
    top: 0,
    cursor: '',
  }).current
  const hit = (x: number, y: number) => {
    let best: [number, number] | undefined
    let near = 22
    s.vines.forEach((v, i) => {
      for (let j = 1; j < N; j++) {
        const d = hypot(v.x[j] - x, v.y[j] - y)
        if (d < near) {
          near = d
          best = [i, j]
        }
      }
    })
    return best
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const top = (host.current?.offsetHeight ?? 0) - 1
    s.top = top
    const count = clamp(round((w - SIDE * 2) / max(8, spacing)), 1, 60)
    const rootX = (i: number) => SIDE + ((i + 0.5) * (w - SIDE * 2)) / count
    if (s.vines.length !== count) {
      s.vines = Array.from({ length: count }, (_, i) => {
        const v = { k: 0.42 + noise(i + 1) * 0.58, grown: 1, calm: rand(0, 1), bloom: i % 3 ? 0 : 1, seed: i } as Vine
        v.x = new Float32Array(N).fill(rootX(i))
        v.y = Float32Array.from({ length: N }, (_, j) => top + (j / (N - 1)) * v.k * length)
        v.ox = v.x.slice()
        v.oy = v.y.slice()
        return v
      })
      s.held = -1
    }

    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    if (pressed && over) [s.held, s.node] = over
    if (!pointer.down) {
      s.held = -1
      s.hand = false
    }
    // the cursor's path since the last frame, so a quick swipe still brushes every vine
    const jump = s.px < -1e3 || !pointer.inside
    const ax = jump ? px : s.px
    const ay = jump ? py : s.py
    const dx = px - ax
    const dy = py - ay
    const moved = hypot(dx, dy)
    s.px = pointer.inside ? px : -1e4
    s.py = py

    let busy = s.held >= 0
    const petals = (x: number, y: number, c: string, n: number) => {
      while (n-- > 0 && s.petals.length < 140 && !reduced) s.petals.push({ x, y, vx: rand(-60, 60) + clamp(dx * 9, -120, 120), vy: rand(-60, 20), a: rand(0, TAU), age: rand(0, 0.4), c })
    }
    const flower = (v: Vine) => flowerColors[v.seed % flowerColors.length] ?? '#ff9ec4'

    s.vines.forEach((v, i) => {
      if (v.grown < 1) {
        v.grown = reduced ? 1 : min(1, v.grown + dt / 3)
        busy = true
      }
      const seg = (v.k * length * v.grown) / (N - 1)
      let stir = 0
      v.x[0] = rootX(i)
      v.y[0] = top
      const keep = exp(-1.9 * dt)
      for (let j = 1; j < N; j++) {
        if (reduced) {
          v.x[j] = v.x[0]
          v.y[j] = top + j * seg
          continue
        }
        const vx = clamp((v.x[j] - v.ox[j]) * keep, -30, 30)
        const vy = clamp((v.y[j] - v.oy[j]) * keep, -30, 30)
        v.ox[j] = v.x[j]
        v.oy[j] = v.y[j]
        v.x[j] += vx
        v.y[j] = max(v.y[j] + vy + 1500 * dt * dt, top + 5) // never up over the element
        // pushed aside by the cursor
        if (pointer.inside && s.held !== i && moved > 0.5) {
          const u = clamp(((v.x[j] - ax) * dx + (v.y[j] - ay) * dy) / (moved * moved), 0, 1)
          const ex = v.x[j] - (ax + dx * u)
          const ey = v.y[j] - (ay + dy * u)
          const d = hypot(ex, ey)
          if (d < 34) {
            const f = ((34 - d) / 34) * min(1, moved / 12)
            v.x[j] += clamp(dx, -26, 26) * f * 0.55 + (ex / (d || 1)) * f * 5
            v.y[j] += clamp(dy, -26, 26) * f * 0.25
            v.calm = 0
          }
        }
      }
      if (s.held === i && !reduced) {
        v.x[s.node] = px
        v.y[s.node] = py
        v.calm = 0
        // pulled further than it will reach: it comes off
        const reach = hypot(px - v.x[0], py - top)
        if (reach > seg * s.node * 1.32 + 14) {
          s.loose.push({ x: [...v.x], y: [...v.y], ox: [...v.ox], oy: [...v.oy], seed: v.seed, from: s.node })
          for (let j = 2; j < N; j += 3) if (v.bloom > 0.3) petals(v.x[j], v.y[j], flower(v), 5)
          v.grown = 0.06
          v.bloom = 0
          for (let j = 0; j < N; j++) {
            v.x[j] = v.ox[j] = v.x[0]
            v.y[j] = v.oy[j] = top + j
          }
          s.held = -1
          s.hand = true
          onSnap?.()
        }
      }
      if (!reduced) {
        for (let it = 0; it < 10; it++) {
          for (let j = 1; j < N; j++) {
            const ex = v.x[j] - v.x[j - 1]
            const ey = v.y[j] - v.y[j - 1]
            const d = hypot(ex, ey) || 1
            const e = (d - seg) / d
            const a = j === 1 ? 0 : 0.5
            v.x[j - 1] += ex * e * a
            v.y[j - 1] += ey * e * a
            v.x[j] -= ex * e * (1 - a)
            v.y[j] -= ey * e * (1 - a)
          }
          if (s.held === i) {
            v.x[s.node] = px
            v.y[s.node] = py
          }
        }
        for (let j = 1; j < N; j++) {
          v.x[j] = clamp(v.x[j], 12, w - 12)
          stir = max(stir, abs(v.x[j] - v.ox[j]) + abs(v.y[j] - v.oy[j]))
        }
      }
      /* left in peace it flowers; shaken, it sheds */
      if (stir > 3 && v.bloom > 0.4) {
        for (let j = 2; j < N; j += 3) petals(v.x[j], v.y[j], flower(v), 3)
        v.bloom = 0
      }
      v.calm = stir > 0.35 ? 0 : v.calm + dt
      const open = v.grown === 1 && (reduced || v.calm > bloomAfter + noise(i) * 1.2) ? 1 : 0
      if (open > v.bloom) v.bloom = min(1, v.bloom + dt * 2.2 + (reduced ? 1 : 0))
      if (stir > 0.03 || v.bloom < 1) busy = true
    })

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const one = (x: ArrayLike<number>, y: ArrayLike<number>, seed: number, bloom: number, size: number) => {
      const c = leafColors[seed % leafColors.length] ?? '#4f9e58'
      const dark = mix(c, '#0c2a18', 40)
      ctx.strokeStyle = dark
      ctx.lineWidth = 2.4 * size
      ctx.beginPath()
      ctx.moveTo(x[0], y[0])
      for (let j = 1; j < N - 1; j++) ctx.quadraticCurveTo(x[j], y[j], (x[j] + x[j + 1]) / 2, (y[j] + y[j + 1]) / 2)
      ctx.lineTo(x[N - 1], y[N - 1])
      ctx.stroke()
      const pale = mix(c, '#fbffb0', 26)
      for (let j = 1; j < N; j++) {
        const a = Math.atan2(y[j] - y[j - 1], x[j] - x[j - 1])
        for (const k of [-1, 1]) {
          const big = (0.75 + noise(seed * 7 + j * 3 + k) * 0.5) * size * scale * (1.12 - j / 26)
          ctx.save()
          ctx.translate(x[j], y[j] - 4 * k)
          ctx.rotate(a + k * (0.85 + noise(j + seed) * 0.4))
          ctx.scale(big, big)
          ctx.fillStyle = k > 0 ? c : dark
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.bezierCurveTo(4, -7.5, 13, -6, 18, 0)
          ctx.bezierCurveTo(13, 6, 4, 7.5, 0, 0)
          ctx.fill()
          ctx.strokeStyle = k > 0 ? pale : c
          ctx.lineWidth = 0.9
          ctx.beginPath()
          ctx.moveTo(1, 0)
          ctx.lineTo(14, 0)
          ctx.stroke()
          ctx.restore()
        }
      }
      if (bloom <= 0) return
      const f = flowerColors[seed % flowerColors.length] ?? '#ff9ec4'
      const b = bloom < 1 ? bloom * (1 + sin(bloom * PI) * 0.45) : 1 // pops a little past full size
      for (let j = 2; j < N; j += 3) {
        const r = 5.4 * b * scale * (0.85 + noise(seed + j) * 0.4)
        ctx.save()
        ctx.translate(x[j], y[j])
        ctx.rotate(seed + j + (1 - b) * 2)
        for (let i = 0; i < 5; i++) {
          ctx.rotate(TAU / 5)
          ctx.fillStyle = i % 2 ? f : mix(f, '#fff', 22)
          ctx.beginPath()
          ctx.ellipse(r, 0, r, r * 0.72, 0, 0, TAU)
          ctx.fill()
        }
        ctx.fillStyle = '#fff3b8'
        ctx.beginPath()
        ctx.arc(0, 0, r * 0.52, 0, TAU)
        ctx.fill()
        ctx.restore()
      }
    }
    for (const v of s.vines) one(v.x, v.y, v.seed, v.bloom, 0.3 + v.grown * 0.7)

    /* vines that came away: limp in the hand, then they drop */
    s.loose = s.loose.filter((v, n) => {
      const inHand = s.hand && n === s.loose.length - 1
      const seg = (length * 0.7) / (N - 1)
      for (let j = 0; j < N; j++) {
        const vx = clamp(v.x[j] - v.ox[j], -26, 26) * 0.99
        const vy = clamp(v.y[j] - v.oy[j], -26, 26) * 0.99
        v.ox[j] = v.x[j]
        v.oy[j] = v.y[j]
        v.x[j] += vx
        v.y[j] += vy + 1500 * dt * dt
      }
      for (let it = 0; it < 6; it++) {
        if (inHand) {
          v.x[v.from] = px
          v.y[v.from] = py
        }
        for (let j = 1; j < N; j++) {
          const ex = v.x[j] - v.x[j - 1]
          const ey = v.y[j] - v.y[j - 1]
          const e = 0.5 - (0.5 * seg) / (hypot(ex, ey) || 1)
          v.x[j - 1] += ex * e
          v.y[j - 1] += ey * e
          v.x[j] -= ex * e
          v.y[j] -= ey * e
        }
      }
      ctx.globalAlpha = clamp((h - v.y[v.from]) / 60, 0, 1)
      one(v.x, v.y, v.seed, 0, 1)
      ctx.globalAlpha = 1
      return v.y[v.from] < h && !reduced
    })

    s.petals = s.petals.filter((p) => {
      p.age += dt
      p.vx *= exp(-1.7 * dt)
      p.vy = lerp(p.vy, 58, min(1, dt * 2.2))
      p.x += (p.vx + sin(p.age * 4 + p.a) * 34) * dt
      p.y += p.vy * dt
      ctx.save()
      ctx.globalAlpha = clamp(min(3 - p.age, (h - p.y) / 30), 0, 1)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a + p.age * 2)
      ctx.fillStyle = p.c
      ctx.beginPath()
      ctx.ellipse(0, 0, 4.6 * scale, 2.8 * scale, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
      return p.age < 3
    })

    const want = s.held >= 0 || s.hand ? 'grabbing' : over ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (!busy && !s.petals.length && !s.loose.length)) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const y = p.clientY - r.top
      if (y > s.top && hit(p.clientX - r.left, y)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[0, SIDE, length + 90, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
