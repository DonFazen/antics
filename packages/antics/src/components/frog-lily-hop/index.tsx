import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FrogLilyHopProps extends AnticProps {
  /** The area the frog hops about in. */
  children: ReactNode
  /** Width of the frog in px. Default 72. */
  size?: number
  /** Frog colour. Default `"#5cbf4a"`. */
  color?: string
  /** Colour of the belly and throat. Default `"#eaf3b8"`. */
  bellyColor?: string
  /** Colour of splashes at the bottom of the area. Default `"#8fdcf0"`. */
  splashColor?: string
  /** How many flies buzz about, at most 8. Default 3. */
  flies?: number
  /** How high it leaps, 1 is normal. Default 1. */
  spring?: number
  /** Things inside the area it can sit on. Default `"[data-pad]"`. */
  pads?: string
  /** Called when it catches a fly. */
  onCatch?: () => void
  className?: string
  style?: CSSProperties
}

interface Fly { x: number; y: number; a: number; gone: number }
interface Drop { x: number; y: number; vx: number; vy: number; r: number }
interface Pad { l: number; r: number; t: number }

const { abs, cos, hypot, max, min, sin, PI } = Math
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A frog that uses the tops of your cards as lily pads. Press anywhere and it
 * blows up its throat; let go and it leaps there, further up the longer you
 * held. It snaps flies out of the air, and misses end in a splash.
 */
export function FrogLilyHop({
  children,
  size = 72,
  color = '#5cbf4a',
  bellyColor = '#eaf3b8',
  splashColor = '#8fdcf0',
  flies = 3,
  spring = 1,
  pads = '[data-pad]',
  onCatch,
  className,
  style,
  ...schedule
}: FrogLilyHopProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const S = size
  const s = useRef({
    x: 0,
    y: 0,
    pad: 0, // which pad it sits on, and where along it (0..1)
    at: 0.5,
    ready: false,
    k: 1, // progress of the leap, 1 when it has landed
    x0: 0,
    y0: 0,
    x1: 0,
    y1: 0,
    top: 0,
    long: 1,
    lean: 0,
    charge: 0,
    aiming: false,
    was: false,
    squash: 0,
    vsq: 0,
    tongue: 0, // 1 → 0 while it is out
    prey: null as Fly | null,
    tx: 0,
    ty: 0,
    gulp: 0,
    rings: [] as { x: number; y: number; r: number; flat: boolean }[],
    drops: [] as Drop[],
    flies: [] as Fly[],
    list: [] as Pad[],
    look: 0,
    quiet: 0,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    s.look -= dt
    if (s.look <= 0 && host.current) {
      s.look = 0.3
      const o = host.current.getBoundingClientRect()
      s.list = [{ l: 0, r: w, t: h - 6 }] // the water along the bottom
      try {
        host.current.querySelectorAll(pads).forEach((e) => {
          const r = e.getBoundingClientRect()
          s.list.push({ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top })
        })
      } catch {
        /* not a valid selector: only the bottom is left to sit on */
      }
      if (!s.ready) s.pad = s.list.length - 1
      s.ready = true
    }
    if (!s.list[s.pad]) s.pad = 0
    const spot = (i: number, at: number) => lerp(s.list[i].l + S * 0.45, s.list[i].r - S * 0.45, at)

    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    s.quiet = pointer.inside && hypot(pointer.vx, pointer.vy) > 5 ? 0 : s.quiet + dt
    if (pressed && pointer.inside && s.k >= 1) {
      s.aiming = true
      s.charge = 0.12
      s.vsq = 3
    }
    if (s.aiming) {
      s.quiet = 0
      s.charge = min(1, s.charge + dt * 1.15)
      if (!pointer.down) {
        /* let go: land on whatever is nearest below or beside the pointer */
        s.aiming = false
        let best = 0
        let far = 1e9
        s.list.forEach((p, i) => {
          if (px < p.l - 14 || px > p.r + 14) return
          const d = abs(p.t - S * 0.3 - py) * (p.t < py - S * 0.5 && i ? 0.8 : 1)
          if (d < far) {
            far = d
            best = i
          }
        })
        const p = s.list[best]
        const wide = p.r - p.l - S * 0.9
        s.x0 = s.x
        s.y0 = s.y
        s.pad = best
        s.at = wide > 0 ? clamp((px - p.l - S * 0.45) / wide, 0, 1) : 0.5
        s.top = (34 + abs(p.t - s.y) * 0.22 + s.charge * 130) * spring
        s.k = reduced ? 1 : 0
        s.long = 0.42 + s.charge * 0.28
        s.vsq = -7
        s.rings.push({ x: s.x, y: s.y - S * 0.4, r: S * 0.3, flat: false })
      }
    } else s.charge = max(0, s.charge - dt * 6)

    s.x1 = spot(s.pad, s.at)
    s.y1 = s.list[s.pad].t
    if (s.k < 1) {
      s.k = min(1, s.k + dt / s.long)
      const x = lerp(s.x0, s.x1, s.k)
      const y = max(S * 1.02, lerp(s.y0, s.y1, s.k) - s.top * 4 * s.k * (1 - s.k))
      s.lean = clamp((x - s.x) * 0.06, -0.7, 0.7) * (1 - s.k * 0.6)
      s.x = x
      s.y = y
      if (s.k === 1) {
        s.vsq = 9
        if (!s.pad) {
          for (let i = 0; i < 22; i++) s.drops.push({ x: s.x + rand(-S, S) * 0.4, y: s.y, vx: rand(-150, 150), vy: -rand(90, 340), r: rand(1.5, 4) })
          s.rings.push({ x: s.x, y: h - 5, r: S * 0.4, flat: true })
        }
      }
    } else {
      s.x = s.x1
      s.y = s.y1 + (s.pad || reduced ? 0 : sin(t * 2) * 2)
      s.lean *= 0.8
    }
    s.vsq += (-s.squash * 300 - s.vsq * 13) * dt
    s.squash = reduced ? 0 : s.squash + s.vsq * dt

    /* flies loop about; one that comes too close is gone */
    const n = clamp(Math.round(flies), 0, 8)
    s.flies.length = min(s.flies.length, n)
    while (s.flies.length < n) s.flies.push({ x: rand(0.1, 0.9) * w, y: rand(0.08, 0.5) * h, a: rand(0, TAU), gone: 0 })
    const mx = s.x
    const my = s.y - S * 0.48
    s.gulp = max(0, s.gulp - dt * 3)
    for (const f of s.flies) {
      if (f.gone > 0) {
        f.gone -= dt
        if (f.gone <= 0) {
          f.x = Math.random() < 0.5 ? 8 : w - 8
          f.y = rand(0.1, 0.4) * h
        }
        continue
      }
      if (reduced || f === s.prey) continue
      f.a += (sin(t * 2.1 + f.gone + f.x * 0.01) * 4 + cos(t * 3.7 + f.y * 0.03) * 3) * dt
      f.x += cos(f.a) * 62 * dt
      f.y += sin(f.a) * 44 * dt
      if (f.x < 12 || f.x > w - 12 || f.y < 12 || f.y > h * 0.62) f.a = Math.atan2(h * 0.3 - f.y, w / 2 - f.x)
      if (!s.prey && s.tongue <= 0 && s.charge < 0.2 && hypot(f.x - mx, f.y - my) < S * 1.9) {
        s.prey = f
        s.tongue = 1
      }
    }
    if (s.tongue > 0) {
      s.tongue -= dt / 0.34
      if (s.prey) {
        s.tx = s.prey.x
        s.ty = s.prey.y
        if (s.tongue < 0.5) {
          s.prey.gone = rand(1.5, 4)
          s.prey = null
          s.gulp = 1
          onCatch?.()
        }
      }
    }

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const fly = (x: number, y: number) => {
      const b = sin(t * 90 + x) * 0.5
      ctx.fillStyle = 'rgba(220,240,255,.75)'
      ell(ctx, x - 3.4, y - 3, 4.2, 2, 0.6 + b)
      ell(ctx, x + 3.4, y - 3, 4.2, 2, -0.6 - b)
      ctx.fillStyle = '#6b7392'
      ell(ctx, x, y, 4, 3.4)
      ctx.fillStyle = '#ff6a5a'
      ell(ctx, x - 1.6, y - 1.1, 1.1, 1.1)
      ell(ctx, x + 1.6, y - 1.1, 1.1, 1.1)
    }
    for (const f of s.flies) if (f.gone <= 0) fly(f.x, f.y)

    const air = s.k < 1 ? 1 : 0
    const dark = mix(color, '#06301a', 35)
    const light = mix(color, '#f4ff9a', 28)
    const c = s.charge
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.lean)
    const q = s.squash * 0.4 + c * 0.16 - air * 0.16
    ctx.scale(S * (1 + q), S * (1 - q))
    /* back legs: folded at rest, trailing in the air */
    for (const k of [-1, 1]) {
      ctx.strokeStyle = dark
      if (air) {
        ctx.lineWidth = 0.13
        ctx.beginPath()
        ctx.moveTo(k * 0.26, -0.18)
        ctx.quadraticCurveTo(k * 0.46, 0.02, k * 0.2, 0.26)
        ctx.stroke()
        foot(ctx, k * 0.2, 0.3, k, dark)
      } else {
        foot(ctx, k * 0.43, -0.02, k, dark)
        ctx.fillStyle = dark
        ell(ctx, k * 0.36, -0.19, 0.17, 0.2, k * 0.35)
      }
    }
    const g = ctx.createLinearGradient(0, -0.75, 0, 0)
    g.addColorStop(0, light)
    g.addColorStop(0.55, color)
    g.addColorStop(1, dark)
    ctx.fillStyle = g
    ell(ctx, 0, -0.27, 0.37, 0.27)
    ctx.fillStyle = bellyColor
    ell(ctx, 0, -0.17, 0.25, 0.165)
    /* front legs */
    for (const k of [-1, 1]) {
      ctx.strokeStyle = color
      ctx.lineWidth = 0.1
      ctx.beginPath()
      ctx.moveTo(k * 0.27, -0.24)
      if (air) ctx.quadraticCurveTo(k * 0.5, -0.25, k * 0.52, -0.42)
      else ctx.quadraticCurveTo(k * 0.29, -0.1, k * 0.2, -0.03)
      ctx.stroke()
      if (!air) foot(ctx, k * 0.2, -0.01, k * 0.6, color)
    }
    /* head */
    for (const k of [-1, 1]) {
      ctx.fillStyle = light
      ell(ctx, k * 0.23, -0.68, 0.16, 0.16)
    }
    ctx.fillStyle = g
    ell(ctx, 0, -0.5, 0.41, 0.235)
    /* throat: the balloon */
    const puff = max(c, s.gulp * 0.25)
    if (puff > 0.02) {
      const r = 0.1 + puff * 0.27
      const b = ctx.createRadialGradient(-r * 0.35, -0.3 - r * 0.2, r * 0.1, 0, -0.24, r * 1.1)
      b.addColorStop(0, '#fff')
      b.addColorStop(0.4, bellyColor)
      b.addColorStop(1, mix(bellyColor, color, 45))
      ctx.fillStyle = b
      ell(ctx, 0, -0.25, r * 1.15, r)
    }
    ctx.strokeStyle = '#1d4a24'
    ctx.fillStyle = '#1d4a24'
    ctx.lineWidth = 0.03
    ctx.beginPath()
    if (s.tongue > 0) {
      ctx.ellipse(0, -0.42, 0.13, 0.08, 0, 0, TAU)
      ctx.fill()
    } else {
      ctx.moveTo(-0.27, -0.49)
      ctx.quadraticCurveTo(0, -0.33 - c * 0.07, 0.27, -0.49)
      ctx.stroke()
    }
    ell(ctx, -0.045, -0.56, 0.014, 0.014)
    ell(ctx, 0.045, -0.56, 0.014, 0.014)
    ctx.fillStyle = 'rgba(255,120,120,.35)'
    ell(ctx, -0.29, -0.45, 0.055, 0.035)
    ell(ctx, 0.29, -0.45, 0.055, 0.035)
    /* eyes */
    const ex = s.prey ? s.prey.x : px
    const ey = s.prey ? s.prey.y : py
    const dx = ex - s.x
    const dy = ey - s.y + S * 0.68
    const e = 0.045 / max(40, hypot(dx, dy))
    const shut = (t * 0.24) % 1 > 0.965 || s.gulp > 0.6
    for (const k of [-1, 1]) {
      if (shut) {
        ctx.strokeStyle = '#1d4a24'
        ctx.beginPath()
        ctx.arc(k * 0.23, -0.7, 0.08, 0.2, PI - 0.2)
        ctx.stroke()
        continue
      }
      ctx.fillStyle = '#fffbe8'
      ell(ctx, k * 0.23, -0.69, 0.115, 0.115)
      ctx.fillStyle = '#15211a'
      ell(ctx, k * 0.23 + dx * e, -0.69 + dy * e, 0.072, 0.066)
      ctx.fillStyle = '#fff'
      ell(ctx, k * 0.23 + dx * e + 0.024, -0.715 + dy * e, 0.022, 0.022)
    }
    ctx.restore()
    if (s.tongue > 0) {
      const u = s.tongue > 0.5 ? (1 - s.tongue) * 2 : s.tongue * 2
      const tx = lerp(mx, s.tx, u)
      const ty = lerp(my + S * 0.06, s.ty, u)
      ctx.strokeStyle = '#ff7d8e'
      ctx.lineWidth = S * 0.075
      ctx.beginPath()
      ctx.moveTo(mx, my + S * 0.06)
      ctx.lineTo(tx, ty)
      ctx.stroke()
      ctx.fillStyle = '#ff7d8e'
      ell(ctx, tx, ty, S * 0.07, S * 0.07)
      if (!s.prey) fly(tx, ty)
    }

    /* croak rings, ripples and splashes */
    ctx.lineWidth = 2
    s.rings = s.rings.filter((r) => {
      r.r += dt * 130
      const a = 1 - r.r / 120
      if (a <= 0 || reduced) return false
      ctx.strokeStyle = splashColor
      ctx.globalAlpha = a * 0.8
      ctx.beginPath()
      if (r.flat) ctx.ellipse(r.x, r.y, r.r, r.r * 0.12, 0, 0, TAU)
      else {
        ctx.arc(r.x, r.y, r.r, -0.5, 0.5)
        ctx.moveTo(r.x + r.r * cos(PI - 0.5), r.y + r.r * sin(PI - 0.5))
        ctx.arc(r.x, r.y, r.r, PI - 0.5, PI + 0.5)
      }
      ctx.stroke()
      return true
    })
    ctx.globalAlpha = 1
    ctx.fillStyle = splashColor
    s.drops = s.drops.filter((d) => {
      d.vy += 900 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      ell(ctx, d.x, d.y, d.r, d.r)
      return d.y < h
    })
    // nobody about: it stops to rest, and so do the flies
    if (reduced || (s.quiet > 25 && s.k >= 1 && s.tongue <= 0)) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)
  return (
    <AnticHost canvasRef={ref} hostRef={host} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU)
  ctx.fill()
}

/** Three toes. */
function foot(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = 0.055
  ctx.beginPath()
  for (const j of [-0.1, 0.02, 0.13]) {
    ctx.moveTo(x, y - 0.03)
    ctx.lineTo(x + j * k, y)
  }
  ctx.stroke()
}
