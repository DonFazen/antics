import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SenkoHanabiHoldProps extends AnticProps {
  /** The button it hangs from. Clicking it lights the sparkler too. */
  children?: ReactNode
  /** Colour of the sparks. Default `"#ffb03a"`. */
  color?: string
  /** Colours twisted into the paper. */
  paperColors?: string[]
  /** Seconds it burns. Default 12. */
  duration?: number
  /** How long the sparks reach, in px. Default 74. */
  reach?: number
  /** Length of the paper strand in px. Default 120. */
  length?: number
  /** How easily a shake drops the bead: 0 never, 1 very easily. Default 0.4. */
  delicate?: number
  /** Light itself once when it first comes into view. Default true. */
  autoLight?: boolean
  /** Called when it goes out: true if it burned to the end. */
  onEnd?: (finished: boolean) => void
  className?: string
  style?: CSSProperties
}

const TOP = 10
const SIDE = 150
const BELOW = 262
const N = 9
const { sin, cos, abs, min, max, hypot, ceil, PI } = Math

/**
 * A paper hand sparkler hangs under a button. Touch the tip to light it: a molten bead
 * swells, crackles into branching stars, softens to falling threads and drops.
 * Swing it gently and the sparks trail; shake it hard and the bead falls early.
 */
export function SenkoHanabiHold({
  children,
  color = '#ffb03a',
  paperColors = ['#e8467c', '#f7d154', '#5b6fd8'],
  duration = 12,
  reach = 74,
  length = 120,
  delicate = 0.4,
  autoLight = true,
  onEnd,
  className,
  style,
  ...schedule
}: SenkoHanabiHoldProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: new Float64Array(N + 1),
    y: new Float64Array(N + 1),
    px: new Float64Array(N + 1),
    py: new Float64Array(N + 1),
    held: false,
    burn: -1, // seconds alight, -1 unlit
    used: 0, // how much of the strand has burned, 0 to 1
    fresh: 1, // a new strand slides down
    shook: 0,
    owed: 0,
    auto: false, // has lit itself
    key: '',
    bead: null as null | { x: number; y: number; vx: number; vy: number; life: number; hops: number },
    sparks: [] as { x: number; y: number; vx: number; vy: number; g: number; life: number; full: number; fork: number; seed: number }[],
    smoke: [] as { x: number; y: number; r: number; life: number; a: number }[],
  }).current

  const hit = (x: number, y: number) => {
    for (let i = 3; i <= N; i++) if (hypot(x - s.x[i], y - s.y[i]) < (i > N - 2 ? 26 : 15)) return true
    return false
  }
  const light = () => {
    if (s.burn < 0 && s.fresh > 0.8 && !s.bead) s.burn = 0
  }
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    light()
    return true
  }
  const out = (finished: boolean) => {
    s.bead = { x: s.x[N], y: s.y[N], vx: (s.x[N] - s.px[N]) * 40, vy: 0, life: 1.5, hops: 0 }
    s.burn = -1
    s.fresh = 0
    onEnd?.(finished)
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    const ax = w / 2
    const ay = h - BELOW
    const key = `${w} ${h} ${length}`
    const seg = (length * (1 - s.used * 0.25)) / N
    if (s.key !== key || reduced) {
      s.key = key
      for (let i = 0; i <= N; i++) {
        s.x[i] = s.px[i] = ax
        s.y[i] = s.py[i] = ay + i * seg
      }
    }
    if (!pointer.down) s.held = false
    const waiting = autoLight && !s.auto && !reduced
    if (waiting && t > 0.7) {
      s.auto = true
      light()
    }
    const over = pointer.inside && hit(pointer.x, pointer.y)
    if (over && (s.burn < 0 || reduced)) light()
    if (reduced && !over && !s.held) s.burn = -1

    // ---- the strand: a light chain with a heavy tip
    let move = 0
    if (!reduced) {
      const steps = max(1, ceil(dt / 0.008))
      const q = dt / steps
      for (let k = 0; k < steps && q; k++) {
        const drag = Math.exp(-q * 1.7)
        for (let i = 1; i <= N; i++) {
          const vx = clamp((s.x[i] - s.px[i]) * drag, -9, 9)
          const vy = clamp((s.y[i] - s.py[i]) * drag, -9, 9)
          s.px[i] = s.x[i]
          s.py[i] = s.y[i]
          s.x[i] += vx
          s.y[i] += vy + 1500 * q * q
          if (over && !s.held) s.x[i] += clamp(pointer.vx, -900, 900) * q * q * 1.4 * (i / N)
        }
        for (let it = 0; it < 12; it++) {
          if (s.held) {
            s.x[N] += (clamp(pointer.x, 20, w - 20) - s.x[N]) * 0.3
            s.y[N] += (clamp(pointer.y, ay + 10, h - 30) - s.y[N]) * 0.3
          }
          for (let i = 0; i < N; i++) {
            const dx = s.x[i + 1] - s.x[i]
            const dy = s.y[i + 1] - s.y[i]
            const d = hypot(dx, dy) || 1
            const e = (d - seg) / d
            const a = i ? 0.5 : 0
            s.x[i] += dx * e * a
            s.y[i] += dy * e * a
            s.x[i + 1] -= dx * e * (1 - a)
            s.y[i + 1] -= dy * e * (1 - a)
          }
        }
      }
      if (q) move = hypot(s.x[N] - s.px[N], s.y[N] - s.py[N]) / q
    }
    const bx = s.x[N]
    const by = s.y[N]

    // ---- burning
    const lit = s.burn >= 0
    let u = -1
    if (lit) {
      if (!reduced) {
        s.burn += dt
        s.used = max(s.used, s.burn / duration)
        // only a real shake counts, and only if it goes on
        s.shook = clamp(s.shook + (move > 620 ? dt * 5 * delicate : -dt * 1.2), 0, 1)
      }
      u = reduced ? 0.42 : s.burn / max(2, duration)
      if (u >= 1 || s.shook >= 1) {
        out(u >= 1)
        u = -1
        s.shook = 0
      }
    } else if (s.fresh < 1) {
      if (!s.bead) s.fresh = reduced ? 1 : min(1, s.fresh + dt * 1.8)
      if (s.fresh > 0.05 && s.used) s.used = 0
    }
    // bud, crackling star, pine needles, willow
    const power = u < 0 ? 0 : u < 0.12 ? 0 : u < 0.62 ? min(1, (u - 0.12) * 4.5) : max(0.12, 1 - (u - 0.62) * 2.5)
    const willow = u > 0.62
    if (u >= 0 && (reduced ? !s.sparks.length : true)) {
      s.owed += reduced ? 26 : power * (willow ? 90 : 135) * dt
      while (s.owed > 1 && s.sparks.length < 150) {
        s.owed--
        const a = rand(0, TAU)
        const v = reach * rand(0.55, 1.25) * (0.55 + power * 0.6) * (willow ? 2 : 5.6)
        const life = willow ? rand(0.5, 0.85) : rand(0.16, 0.34)
        s.sparks.push({ x: bx, y: by, vx: cos(a) * v, vy: sin(a) * v - (willow ? 30 : 0), g: willow ? 330 : 60, life: reduced ? 0.12 : life, full: life, fork: willow ? 0 : rand(0, 1) < 0.35 + power * 0.5 ? 1 : 0, seed: rand(0, 9) })
      }
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const drop = (1 - s.fresh) * -length
    if (s.fresh > 0.02 || s.bead) strand(ctx, s.bead ? 0 : drop, ay)
    if (u >= 0) {
      const r = (3.4 + min(1, u * 7) * 5.2) * (u > 0.8 ? 1 - (u - 0.8) * 1.6 : 1) + (reduced ? 0 : sin(t * 31) * 0.35)
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, 34 + power * reach)
      g.addColorStop(0, 'rgba(255,170,60,.5)')
      g.addColorStop(0.35, 'rgba(255,110,30,.14)')
      g.addColorStop(1, 'rgba(255,90,20,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(bx, by, 34 + power * reach, 0, TAU)
      ctx.fill()
      drip(ctx, bx, by, r, 1)
    } else if (!s.bead && s.fresh === 1) {
      // powder at the tip, waiting
      ctx.fillStyle = '#4a4552'
      ctx.beginPath()
      ctx.ellipse(bx, by - 5, 3.2, 8, 0, 0, TAU)
      ctx.fill()
    }

    for (const p of s.sparks) {
      if (!reduced) {
        p.life -= dt
        p.vx *= 1 - 2.6 * dt
        p.vy += (p.g - p.vy * 1.4) * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.fork && p.life < p.full * 0.45) {
          // each needle bursts into a little star of its own
          p.fork = 0
          for (let i = 0; i < 5 && s.sparks.length < 260; i++) {
            const a = p.seed + (i / 5) * TAU + rand(-0.4, 0.4)
            const v = reach * rand(1.6, 3.4)
            const life = rand(0.08, 0.19)
            s.sparks.push({ x: p.x, y: p.y, vx: p.vx * 0.2 + cos(a) * v, vy: p.vy * 0.2 + sin(a) * v, g: 40, life, full: life, fork: 0, seed: 0 })
          }
        }
      }
      const k = clamp(p.life / p.full, 0, 1)
      const tail = p.g > 200 ? 0.15 : 0.085
      const ex = reduced ? p.x + p.vx * 0.13 : p.x
      const ey = reduced ? p.y + p.vy * 0.13 : p.y
      const ox = reduced ? p.x : p.x - p.vx * tail
      const oy = reduced ? p.y : p.y - p.vy * tail
      for (const [lw, c, o] of [[3.4, color, 0.45], [1.3, k > 0.45 ? '#fff6d8' : color, 1]] as const) {
        ctx.globalAlpha = o * min(1, k * 2.2)
        ctx.strokeStyle = c
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.moveTo(ox, oy)
        ctx.quadraticCurveTo((ox + ex) / 2 + sin(p.seed * 7) * 3, (oy + ey) / 2 - (p.g > 200 ? 5 : 0), ex, ey)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    s.sparks = s.sparks.filter((p) => p.life > 0 && (!reduced || u >= 0))

    const b = s.bead
    if (b) {
      b.life -= reduced ? 9 : dt
      b.vy += 1500 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.y > h - 26) {
        b.y = h - 26
        b.vy *= -0.38
        b.vx *= 0.6
        if (b.hops++ < 3) for (let i = 0; i < 14 - b.hops * 3; i++) {
          const a = rand(-PI, 0)
          const v = rand(60, 260)
          const life = rand(0.2, 0.5)
          s.sparks.push({ x: b.x, y: b.y, vx: cos(a) * v, vy: sin(a) * v, g: 500, life, full: life, fork: 0, seed: i })
        }
      }
      drip(ctx, b.x, b.y, 5.4 * clamp(b.life, 0.3, 1), clamp(b.life * 1.6, 0, 1))
      if (rand() < 0.35) s.smoke.push({ x: b.x, y: b.y - 4, r: 3, life: 1, a: rand(0, 9) })
      if (b.life <= 0) s.bead = null
    }
    for (const m of s.smoke) {
      m.life -= dt * 0.8
      m.y -= 34 * dt
      m.x += sin(t * 2 + m.a) * 12 * dt
      m.r += 11 * dt
      ctx.fillStyle = `rgba(190,195,210,${max(0, m.life) * 0.2})`
      ctx.beginPath()
      ctx.arc(m.x, m.y, m.r, 0, TAU)
      ctx.fill()
    }
    s.smoke = reduced ? [] : s.smoke.filter((m) => m.life > 0).slice(-30)
    return !reduced && (waiting || s.held || s.burn >= 0 || !!b || s.fresh < 1 || !!s.sparks.length || !!s.smoke.length || move > 4 || (over && abs(pointer.vx) > 5))
  }

  const drip = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, heat: number) => {
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r)
    g.addColorStop(0, heat > 0.5 ? '#fff7d0' : '#ffb27a')
    g.addColorStop(0.45, heat > 0.5 ? '#ffb02e' : '#c4451c')
    g.addColorStop(1, heat > 0.5 ? '#f0420f' : '#4a1a10')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }

  /** Twisted tissue paper: candy stripes that taper to a dark, thin end. */
  const strand = (ctx: CanvasRenderingContext2D, dy: number, ay: number) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, ay, 4000, 4000)
    ctx.clip()
    ctx.translate(0, dy)
    const end = s.bead ? N - 1 : N
    for (let i = 0; i < end; i++) {
      for (let k = 0; k < 3; k++) {
        const a = k / 3
        const b = (k + 1) / 3
        const j = i * 3 + k
        ctx.strokeStyle = i > N - 3 ? '#8a8292' : (paperColors[j % max(1, paperColors.length)] ?? '#e8467c')
        ctx.lineWidth = 5.4 - (j / (N * 3)) * 3.2
        ctx.beginPath()
        ctx.moveTo(s.x[i] + (s.x[i + 1] - s.x[i]) * a, s.y[i] + (s.y[i + 1] - s.y[i]) * a)
        ctx.lineTo(s.x[i] + (s.x[i + 1] - s.x[i]) * b, s.y[i] + (s.y[i + 1] - s.y[i]) * b)
        ctx.stroke()
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,.4)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < end; i++) ctx.lineTo(s.x[i] - 1.2, s.y[i])
    ctx.stroke()
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // a press only belongs to the toy when it lands on it; everything else passes through
  const press = useRef(grab)
  press.current = grab
  useEffect(() => {
    const c = ref.current
    if (!c || !enabled) return
    const start = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'changedTouches' in e ? e.changedTouches[0] : e
      const r = c.getBoundingClientRect()
      if (('button' in e && e.button) || !press.current(p.clientX - r.left, p.clientY - r.top)) return
      e.preventDefault()
      wake()
    }
    window.addEventListener('mousedown', start)
    window.addEventListener('touchstart', start, { passive: false })
    return () => {
      window.removeEventListener('mousedown', start)
      window.removeEventListener('touchstart', start)
      c.style.pointerEvents = 'none'
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={{ width: 'fit-content', ...style }}>
      <div
        onClick={() => {
          light()
          wake()
        }}
      >
        {children}
      </div>
    </AnticHost>
  )
}
