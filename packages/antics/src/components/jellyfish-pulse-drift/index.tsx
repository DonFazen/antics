import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface JellyfishPulseDriftProps extends AnticProps {
  /** The area the jellyfish drift through. */
  children: ReactNode
  /** How many, at most 8. Default 3. */
  count?: number
  /** Width of the bell in px. Default 74. */
  size?: number
  /** Body colours, used in turn. */
  colors?: string[]
  /** Colour they flash when poked. Default `"#9ffcff"`. */
  glowColor?: string
  /** Length of the tentacles, 1 is normal. Default 1. */
  tentacles?: number
  /** Things inside the area that tentacles drape over. Default `"button, input, [data-reef]"`. */
  drape?: string
  /** Called when one is poked. */
  onPoke?: () => void
  className?: string
  style?: CSSProperties
}

interface Jelly {
  x: number
  y: number
  vx: number
  vy: number
  tilt: number
  /** Where it is in its pulse, 0..1, and how fast it pulses. */
  beat: number
  haste: number
  glow: number
  k: number
  /** Where it likes to be, 0..1 across. */
  home: number
  /** Tentacle points: x, y, previous x, previous y. */
  p: Float32Array
}
interface Box { l: number; t: number; r: number; b: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number }

const { abs, cos, exp, hypot, max, min, sin } = Math
const ARMS = 6
const M = 10 // points in each tentacle
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * Jellyfish pulse through a page area, and their tentacles drape over the
 * edges of whatever they brush against. Poke one: it squashes, lights up and
 * jets off in a shower of sparks. Or hold it and drag it about by the bell.
 */
export function JellyfishPulseDrift({
  children,
  count = 3,
  size = 74,
  colors = ['#b48cff', '#ff8fc4', '#6fb8ff'],
  glowColor = '#9ffcff',
  tentacles = 1,
  drape = 'button, input, [data-reef]',
  onPoke,
  className,
  style,
  ...schedule
}: JellyfishPulseDriftProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const R = size / 2
  const s = useRef({
    all: [] as Jelly[],
    sparks: [] as Spark[],
    boxes: [] as Box[],
    look: 0,
    was: false,
    held: undefined as Jelly | undefined,
    lx: 0,
    ly: 0,
    moved: 0,
    cursor: '',
  }).current
  const hit = (x: number, y: number) => s.all.filter((j) => abs(x - j.x) < R * 1.15 && y > j.y - R * 1.2 && y < j.y + R * 0.7).pop()

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    s.look -= dt
    if (s.look <= 0 && host.current) {
      s.look = 0.4
      const o = host.current.getBoundingClientRect()
      try {
        s.boxes = [...host.current.querySelectorAll(drape)].map((e) => {
          const r = e.getBoundingClientRect()
          return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }
        })
      } catch {
        s.boxes = [] // not a valid selector
      }
    }
    const seg = (size * 0.2 * tentacles * 8) / M
    const n = clamp(Math.round(count), 0, 8)
    s.all.length = min(s.all.length, n)
    while (s.all.length < n) {
      const i = s.all.length
      const home = [0.5, 0.86, 0.12, 0.68, 0.3, 0.94, 0.05, 0.58][i]
      const x = w * home
      const y = h * [0.36, 0.3, 0.66, 0.75, 0.2, 0.7, 0.3, 0.6][i]
      const p = new Float32Array(ARMS * M * 4)
      for (let k = 0; k < ARMS * M; k++) {
        p[k * 4] = p[k * 4 + 2] = x + ((k / M) | 0) * 5 - 12
        p[k * 4 + 1] = p[k * 4 + 3] = y + (k % M) * seg
      }
      s.all.push({ home, x, y, vx: 0, vy: 0, tilt: 0, beat: i * 0.37, haste: 1, glow: 0, k: [1, 0.78, 0.9][i % 3], p })
    }

    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    if (pressed && over) {
      const j = over
      s.held = j
      s.lx = px
      s.ly = py
      s.moved = 0
      // jets off, away from the finger
      const dx = j.x - px
      const d = hypot(dx, R) || 1
      j.vx += (dx / d) * 620
      j.vy -= 420
      j.glow = 1
      j.haste = 3.4
      j.beat = 0
      if (!reduced) for (let i = 0; i < 16 && s.sparks.length < 80; i++) s.sparks.push({ x: j.x + rand(-R, R), y: j.y + rand(-4, 14), vx: rand(-130, 130), vy: rand(-60, 160), life: rand(0.7, 1.6) })
      onPoke?.()
    }
    if (!pointer.down) s.held = undefined
    else s.moved = max(s.moved, hypot(px - s.lx, py - s.ly))

    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'

    s.all.forEach((j, i) => {
      const r = R * j.k
      const color = colors[i % colors.length] ?? '#b48cff'
      let squeeze = 0
      if (!reduced) {
        const before = j.beat
        j.beat = (j.beat + (dt * j.haste) / 2.6) % 1
        // squeeze quickly, open slowly
        squeeze = j.beat < 0.22 ? sin((j.beat / 0.22) * TAU * 0.25) : cos(((j.beat - 0.22) / 0.78) * TAU * 0.25) ** 1.5
        // each squeeze pushes it the way the bell points; near the top it lets itself sink instead
        const rising = clamp((j.y - h * 0.24) / (h * 0.3), 0, 1.4)
        if (j.beat < 0.22 && s.held !== j) {
          j.vy -= cos(j.tilt) * 260 * rising * j.haste * dt
          j.vx += sin(j.tilt) * 200 * j.haste * dt
        }
        if (j.beat < before) j.tilt += rand(-0.25, 0.25)
        j.haste = lerp(j.haste, 1, min(1, dt * 0.9))
        j.glow = max(0, j.glow - dt * 0.45)
        j.vy += 13 * dt
        j.vx *= exp(-1.5 * dt)
        j.vy *= exp(-1.5 * dt)
        // everyone has a lane of their own, and drifts back to it
        j.vx += (j.home * w + sin(t * 0.13 + i * 2) * w * 0.09 - j.x) * 0.3 * dt
        // bells keep off things and inside the area
        for (const b of s.boxes) {
          const cx = clamp(j.x, b.l, b.r)
          const cy = clamp(j.y, b.t, b.b)
          const dx = j.x - cx || 0.01
          const dy = j.y - cy
          const d = hypot(dx, dy)
          const reach = r * 1.15
          if (d < reach) {
            const f = d < 1 ? 1 : (reach - d) / d
            j.vx += (d < 1 ? (j.x < (b.l + b.r) / 2 ? -9 : 9) : dx * f) * 22 * dt * 10
            j.vy += dy * f * 22 * dt * 10
          }
        }
        j.vx += (max(0, r * 1.3 - j.x) - max(0, j.x - w + r * 1.3)) * 14 * dt
        j.vy += (max(0, r * 1.2 - j.y) - max(0, j.y - h + r * 1.6)) * 14 * dt
        if (s.held === j && s.moved > 4) {
          j.vx = lerp(j.vx, (px - j.x) * 11, min(1, dt * 14))
          j.vy = lerp(j.vy, (py + r * 0.3 - j.y) * 11, min(1, dt * 14))
        }
        j.x = clamp(j.x + j.vx * dt, r * 0.8, w - r * 0.8)
        j.y = clamp(j.y + j.vy * dt, r * 1.05, h - r * 0.4)
        j.tilt = lerp(j.tilt, clamp(j.vx * 0.003, -0.7, 0.7), min(1, dt * 2.2))
      } else if (s.held === j) {
        j.x = px
        j.y = py
        j.glow = 1
      }
      const wide = r * (1 - squeeze * 0.24)
      const tall = r * (0.86 + squeeze * 0.2)
      const body = j.glow > 0 ? mix(color, glowColor, j.glow * 75) : color
      const ca = cos(j.tilt)
      const sa = sin(j.tilt)

      /* tentacles: little ropes pinned to the bell, held up by whatever they fall across */
      const p = j.p
      for (let a = 0; a < ARMS; a++) {
        const u = (a / (ARMS - 1)) * 2 - 1
        const base = a * M * 4
        const ax = u * wide * 0.72
        const ay = r * 0.1
        p[base] = j.x + ax * ca - ay * sa
        p[base + 1] = j.y + ax * sa + ay * ca
        const len = seg * j.k * (a % 2 ? 1 : 0.72)
        for (let k = 1; k < M; k++) {
          const q = base + k * 4
          const vx = (p[q] - p[q + 2]) * exp(-2.6 * dt)
          const vy = (p[q + 1] - p[q + 3]) * exp(-2.6 * dt)
          p[q + 2] = p[q]
          p[q + 3] = p[q + 1]
          if (reduced) {
            p[q] = p[base]
            p[q + 1] = p[base + 1] + k * len
          } else {
            p[q] += vx + sin(t * 1.7 - k * 0.7 + a) * 11 * dt * dt * 6
            p[q + 1] += vy + 120 * dt * dt
          }
        }
        for (let it = 0; it < 4; it++) {
          for (let k = 1; k < M; k++) {
            const q = base + k * 4
            const dx = p[q] - p[q - 4]
            const dy = p[q + 1] - p[q - 3]
            const d = hypot(dx, dy) || 1
            const e = (d - len) / d
            const share = k === 1 ? 1 : 0.6
            p[q] -= dx * e * share
            p[q + 1] -= dy * e * share
            if (k > 1) {
              p[q - 4] += dx * e * 0.4
              p[q - 3] += dy * e * 0.4
            }
            for (const b of s.boxes) {
              const L = p[q] - b.l, T = p[q + 1] - b.t, Q = b.r - p[q], B = b.b - p[q + 1]
              const m = min(L, T, Q, B)
              if (m <= 0) continue
              if (m === T) p[q + 1] = b.t
              else if (m === B) p[q + 1] = b.b
              else p[q] = m === L ? b.l : b.r
            }
          }
        }
        ctx.beginPath()
        ctx.moveTo(p[base], p[base + 1])
        for (let k = 1; k < M - 1; k++) {
          const q = base + k * 4
          ctx.quadraticCurveTo(p[q], p[q + 1], (p[q] + p[q + 4]) / 2, (p[q + 1] + p[q + 5]) / 2)
        }
        ctx.strokeStyle = mix(body, 'transparent', a % 2 ? 45 : 25)
        ctx.lineWidth = r * (a % 2 ? 0.05 : 0.1)
        ctx.stroke()
      }

      ctx.save()
      ctx.translate(j.x, j.y)
      ctx.rotate(j.tilt)
      if (j.glow > 0) {
        const g = ctx.createRadialGradient(0, -r * 0.3, r * 0.3, 0, -r * 0.3, r * 2.3)
        g.addColorStop(0, mix(glowColor, 'transparent', 100 - j.glow * 60))
        g.addColorStop(1, mix(glowColor, 'transparent', 99.5))
        ctx.fillStyle = g
        ctx.fillRect(-r * 3, -r * 3, r * 6, r * 6)
      }
      /* bell, with a frill along the bottom */
      ctx.beginPath()
      ctx.moveTo(-wide, r * 0.12)
      ctx.bezierCurveTo(-wide * 1.05, -tall * 1.25, wide * 1.05, -tall * 1.25, wide, r * 0.12)
      for (let k = 0; k < 6; k++) {
        const x = wide * (1 - (k + 1) / 3)
        ctx.quadraticCurveTo(x + wide / 6, r * (0.34 + 0.05 * sin(t * 3 + k)), x, r * 0.12)
      }
      const g = ctx.createRadialGradient(-wide * 0.3, -tall * 0.6, r * 0.1, 0, -r * 0.1, r * 1.15)
      g.addColorStop(0, mix(mix(body, '#fff', 60), 'transparent', 12))
      g.addColorStop(0.55, mix(body, 'transparent', 22))
      g.addColorStop(1, mix(body, 'transparent', 5))
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = mix(body, '#ffffffb0', 60)
      ctx.lineWidth = 1.4
      ctx.stroke()
      /* spots, shine and face */
      ctx.fillStyle = mix(body, '#ffffff80', 55)
      for (const [x, y, q] of [[-0.05, -0.68, 0.1], [0.28, -0.56, 0.08], [0.5, -0.34, 0.06], [-0.34, -0.55, 0.07]]) dot(ctx, x * wide, y * tall, q * r)
      ctx.strokeStyle = '#ffffffb0'
      ctx.lineWidth = r * 0.07
      ctx.beginPath()
      ctx.arc(-wide * 0.1, -tall * 0.12, wide * 0.72, 3.4, 3.95)
      ctx.stroke()
      const dx = px - j.x
      const dy = py - j.y
      const e = (r * 0.05) / max(30, hypot(dx, dy))
      const shut = (t * 0.31 + i * 0.4) % 1 > 0.96
      ctx.fillStyle = '#241a3d'
      ctx.strokeStyle = '#241a3d'
      ctx.lineWidth = r * 0.055
      for (const k of [-1, 1]) {
        const x = k * wide * 0.27 + dx * e
        const y = -r * 0.14 + dy * e
        ctx.fillStyle = '#241a3d'
        ctx.beginPath()
        ctx.ellipse(x, y, r * 0.09, r * (shut ? 0.02 : j.glow > 0.4 ? 0.15 : 0.12), 0, 0, TAU)
        ctx.fill()
        ctx.fillStyle = '#fff'
        if (!shut) dot(ctx, x + r * 0.03, y - r * 0.04, r * 0.035)
        ctx.fillStyle = 'rgba(255,90,140,.45)'
        dot(ctx, k * wide * 0.45, r * 0.02, r * 0.075)
      }
      ctx.beginPath()
      if (j.glow > 0.4) ctx.arc(0, r * 0.03, r * 0.06, 0, TAU)
      else ctx.arc(0, -r * 0.07, r * 0.1, 0.5, Math.PI - 0.5)
      ctx.stroke()
      ctx.restore()
    })

    s.sparks = s.sparks.filter((p) => {
      p.life -= dt
      p.vx *= exp(-2 * dt)
      p.vy = p.vy * exp(-2 * dt) - 14 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const a = clamp(p.life, 0, 1)
      ctx.fillStyle = mix(glowColor, 'transparent', 100 - a * 30)
      dot(ctx, p.x, p.y, 6)
      ctx.fillStyle = mix(glowColor, 'transparent', 100 - a * 100)
      dot(ctx, p.x, p.y, 2)
      return p.life > 0
    })

    const want = s.held ? 'grabbing' : over ? 'pointer' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top)) e.preventDefault()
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
    <AnticHost canvasRef={ref} hostRef={host} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
