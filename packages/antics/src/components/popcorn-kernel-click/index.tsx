import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PopcornKernelClickProps extends AnticProps {
  /** The page or card. Popcorn piles up along its bottom edge. */
  children: ReactNode
  /** CSS selector for the elements inside that pop when pressed. Default `'button'`. */
  trigger?: string
  /** Pieces per click. Holding the button keeps them coming. Default 4. */
  amount?: number
  /** Colour of the popped corn. */
  color?: string
  /** Colour of the butter and the unpopped kernels. */
  butter?: string
  /** Size of a piece in px. Default 26. */
  size?: number
  /** Most pieces at once; the oldest shrink away first. Default 90. */
  maxPieces?: number
  className?: string
  style?: CSSProperties
}

interface Piece {
  x: number
  y: number
  ox: number
  oy: number
  a: number
  va: number
  /** Which drawing it uses. */
  k: number
  age: number
  /** Seconds until the kernel bursts. */
  fuse: number
  /** 1, or shrinking to 0 when it makes room for others. */
  gone: number
  /** Relative size. */
  f: number
}

const KINDS = 5
const HARD_CAP = 150

/** Popped corn: a few puffy lobes round a buttery heart. */
function sprite(kind: number, size: number, color: string, butter: string) {
  const c = document.createElement('canvas')
  const px = Math.ceil(size * 1.3 * 2)
  c.width = c.height = px
  const g = c.getContext('2d')!
  g.scale(px / 2.6, px / 2.6)
  g.translate(1.3, 1.3)
  const n = 4 + (kind % 2)
  const lobes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + kind * 1.3
    const r = 0.44 + 0.13 * Math.sin(kind * 7 + i * 2.7)
    return [Math.cos(a) * 0.5, Math.sin(a) * 0.46, r]
  })
  lobes.push([0.05, -0.08, 0.46])
  g.fillStyle = `color-mix(in srgb,${butter},#7a3c00 45%)`
  for (const [x, y, r] of lobes) {
    g.beginPath()
    g.arc(x, y + 0.06, r + 0.05, 0, TAU)
    g.fill()
  }
  for (const [x, y, r] of lobes) {
    const f = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r)
    f.addColorStop(0, `color-mix(in srgb,${color},#fff 60%)`)
    f.addColorStop(0.55, color)
    f.addColorStop(1, `color-mix(in srgb,${color},${butter} 75%)`)
    g.fillStyle = f
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fill()
  }
  // a flash of hull in the creases
  g.strokeStyle = `color-mix(in srgb,${butter},#8a4200 40%)`
  g.lineWidth = 0.07
  g.lineCap = 'round'
  g.beginPath()
  g.arc(0.05, 0.05, 0.3, kind, kind + 1.1)
  g.stroke()
  g.beginPath()
  g.arc(-0.12, 0.02, 0.2, kind + 2.6, kind + 3.6)
  g.stroke()
  return c
}

/**
 * Press a button and it pops corn. Kernels jump out, burst in the air, bounce
 * and pile up along the bottom edge. Hold it for a whole panful, then sweep
 * the pile about with the pointer, or right out of the side.
 */
export function PopcornKernelClick({
  children,
  trigger = 'button',
  amount = 4,
  color = '#fff3d6',
  butter = '#ffc233',
  size = 26,
  maxPieces = 90,
  className,
  style,
  ...schedule
}: PopcornKernelClickProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const s = useRef({ list: [] as Piece[], art: [] as HTMLCanvasElement[], key: '', owed: 0, hold: false, box: null as DOMRect | null, hx: 0, hy: 0, px: -1e4, py: 0, w: 0, calm: 0, n: 0 }).current

  const add = (x: number, y: number, up: boolean) => {
    const vx = up ? rand(-4.6, 4.6) : 0
    s.list.push({ x, y, ox: x - vx, oy: y + (up ? rand(7, 11.5) : 0), a: rand(0, TAU), va: rand(-9, 9), k: s.n++ % KINDS, age: 0, fuse: up ? rand(0.05, 0.3) : 0, gone: 1, f: rand(0.82, 1.12) })
    if (s.list.length > HARD_CAP) s.list.shift()
  }

  const draw = ({ ctx, canvas, w, h, dt, pointer, reduced, readColor }: Frame) => {
    if (w < 20 || h < 20) return false // hidden for now: keep everything where it is
    const { list } = s
    const [corn, fat] = [color, butter].map(readColor)
    const key = [corn, fat, size].join()
    if (key !== s.key) {
      s.key = key
      s.art = Array.from({ length: KINDS }, (_, k) => sprite(k, size, corn, fat))
    }
    const R = size * 0.42
    const first = !s.w
    if (!first && w !== s.w) for (const p of list) p.x = p.ox = (p.x * w) / s.w
    s.w = w
    if (first) for (let i = 0; i < 16; i++) add(w * 0.5 + rand(-70, 70), h - 20 - i * 7, false)

    // held down: keep popping
    if (s.hold && pointer.down) s.owed += dt * 16
    if (!pointer.down) s.hold = false
    for (; s.owed >= 1; s.owed--) {
      const b = s.box
      const c = canvas.getBoundingClientRect()
      if (b) add(b.x - c.x + b.width * rand(0.2, 0.8), b.y - c.y + b.height * 0.35, true)
    }
    let extra = -maxPieces
    for (const p of list) if (p.gone === 1) extra++
    for (const p of list) {
      if (extra-- > 0 && p.gone === 1) p.gone = 0.99
      if (p.gone < 1) p.gone -= dt * 4
    }
    for (let i = list.length - 1; i >= 0; i--) if (list[i].gone <= 0 || list[i].x < -size || list[i].x > w + size) list.splice(i, 1)

    /* physics in fixed 1/120 s steps: gravity, walls, each other, and the pointer's broom */
    const steps = first || reduced ? 260 : Math.max(1, Math.round(dt * 120))
    const jump = s.px < -1e3 || !pointer.inside
    const fx = jump ? pointer.x : s.px
    const fy = jump ? pointer.y : s.py
    const mx = pointer.x - fx
    const my = pointer.y - fy
    const len2 = mx * mx + my * my
    s.px = pointer.inside ? pointer.x : -1e4
    s.py = pointer.y
    let fastest = 0
    for (let k = 0; k < steps; k++) {
      fastest = 0
      for (const p of list) {
        const vx = (p.x - p.ox) * 0.996
        const vy = (p.y - p.oy) * 0.996
        fastest = Math.max(fastest, Math.abs(vx) + Math.abs(vy))
        p.ox = p.x
        p.oy = p.y
        p.x += vx
        p.y += vy + 0.115
      }
      if (len2 > 1 && !s.hold && k < Math.max(1, dt * 120)) {
        const broom = 20 + R
        for (const p of list) {
          if (p.age < 0.35) continue
          const u = clamp(((p.x - fx) * mx + (p.y - fy) * my) / len2, 0, 1)
          const ex = p.x - fx - mx * u
          const ey = p.y - fy - my * u
          const e = Math.hypot(ex, ey)
          if (e > broom) continue
          // carried along in front, with a little lift
          p.x += clamp(mx, -60, 60) * 0.22 + (ex / (e || 1)) * 0.8
          p.y += clamp(my, -40, 20) * 0.12 - Math.min(2.4, Math.abs(mx) * 0.05)
        }
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < list.length; i++) {
          const a = list[i]
          for (let j = i + 1; j < list.length; j++) {
            const b = list[j]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const min = R * (a.f * a.gone + b.f * b.gone)
            if (dx > min || dx < -min || dy > min || dy < -min) continue
            const d = Math.hypot(dx, dy) || 0.01
            if (d >= min || a.fuse > 0 || b.fuse > 0) continue
            const e = ((min - d) / d) * 0.42
            a.x -= dx * e
            a.y -= dy * e
            b.x += dx * e
            b.y += dy * e
          }
          const r = R * a.f
          if (a.y > h - r) {
            const v = a.y - a.oy
            a.y = h - r
            a.oy = v > 1.6 ? a.y + v * 0.42 : a.y
            a.ox += (a.x - a.ox) * 0.3
          }
          // the sides hold a pile in, but a hard sweep sends it out
          const v = Math.abs(a.x - a.ox)
          if (v < 5.5 && a.x > -r && a.x < w + r) a.x = clamp(a.x, r, w - r)
        }
      }
    }
    for (const p of list) {
      const v = Math.hypot(p.x - p.ox, p.y - p.oy)
      p.age += dt
      p.a += reduced ? 0 : (p.va * clamp(v / 4, 0, 1) + (p.x - p.ox) * 1.4) * dt
    }
    s.calm = fastest < 0.24 ? s.calm + dt : 0

    ctx.clearRect(0, 0, w, h)
    for (const p of list) {
      const since = reduced ? 9 : p.age - p.fuse
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.a)
      if (since < 0) {
        ctx.scale(size * 0.2, size * 0.2)
        ctx.fillStyle = butter
        ctx.beginPath()
        ctx.moveTo(0, -1.3)
        ctx.bezierCurveTo(1.5, 0, 1, 1.2, 0, 1.2)
        ctx.bezierCurveTo(-1, 1.2, -1.5, 0, 0, -1.3)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.6)'
        ctx.beginPath()
        ctx.arc(-0.3, 0.1, 0.25, 0, TAU)
        ctx.fill()
      } else {
        if (p.fuse) {
          p.fuse = 0
          p.age = 0
          p.oy += 2.2 // the burst gives it another kick
        }
        const pop = since > 0.3 ? 1 : 1 + 0.75 * Math.exp(-since * 16) * Math.cos(since * 38)
        const d = size * 1.3 * p.f * p.gone * pop
        ctx.drawImage(s.art[p.k], -d / 2, -d / 2, d, d)
      }
      ctx.restore()
    }
    return !reduced && (s.calm < 0.4 || s.hold)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const amountRef = useRef(amount)
  amountRef.current = amount

  useEffect(() => {
    const host = hostRef.current
    if (!host || !enabled) return
    const find = (e: Event) => {
      try {
        return (e.target as Element).closest(trigger)
      } catch {
        return null // not a valid selector
      }
    }
    const pop = (el: Element, hold: boolean) => {
      s.box = el.getBoundingClientRect()
      s.owed = Math.max(s.owed, amountRef.current)
      s.hold = hold
      s.calm = 0
      wake()
    }
    const down = (e: PointerEvent) => {
      const el = e.button ? null : find(e)
      if (el) pop(el, true)
    }
    // the keyboard clicks without a pointer
    const click = (e: MouseEvent) => {
      const el = e.detail ? null : find(e)
      if (el) pop(el, false)
    }
    host.addEventListener('pointerdown', down)
    host.addEventListener('click', click)
    return () => {
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('click', click)
    }
  }, [enabled, trigger])

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
