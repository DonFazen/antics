import { useRef, useEffect, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface CupidArrowLinkProps extends AnticProps {
  /** The area to shoot across. */
  children: ReactNode
  /** CSS selector, inside this area, of what can be hit. Default "[data-heart]". */
  targets?: string
  /** Where the bow is, 0 to 1 across. Default 0.16. */
  x?: number
  /** Where the bow is, 0 to 1 down. Default 0.6. */
  y?: number
  /** Size of the bow. Default 1. */
  scale?: number
  /** Colour of the bow. Default gold. */
  bowColor?: string
  /** Colour of the hearts and feathers. Default pink. */
  heartColor?: string
  /** Hearts that burst out on a hit. Default 16. */
  hearts?: number
  /** Called with the element that was hit. */
  onHit?: (element: Element) => void
  className?: string
  style?: CSSProperties
}

interface Arrow {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  /** What it is stuck in, and where on it. */
  el: Element | null
  ex: number
  ey: number
  /** Seconds since it stuck. */
  age: number
}

const { hypot, sin, cos, atan2, min, max, exp, PI, abs } = Math
const G = 620
const LONG = 88 // arrow length
const PULL = 92 // furthest the string comes back
const FAST = 1180

/**
 * Cupid's bow, ready to shoot. Pull the string back, aim and let go: the
 * arrow flies in an arc and sticks quivering in whatever card it hits, with
 * a burst of hearts. Pull an arrow out again by tapping it.
 */
export function CupidArrowLink({
  children,
  targets = '[data-heart]',
  x: bowX = 0.16,
  y: bowY = 0.6,
  scale = 1,
  bowColor = '#e6ae3c',
  heartColor = '#ff3f74',
  hearts = 16,
  onHit,
  className,
  style,
  ...schedule
}: CupidArrowLinkProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    w: 0,
    h: 0,
    /** Aim, how far the string is back, and its twang after a shot. */
    a: -0.25,
    pull: 0,
    dpull: 0,
    down: false,
    held: false,
    /** Seconds until the next arrow is on the string. */
    load: 0,
    arrows: [] as Arrow[],
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number }[],
    turn: 0,
  }).current
  const at = () => [clamp(s.w * bowX, 56 * scale, s.w - 56 * scale), s.h * bowY]

  const stuck = (x: number, y: number) =>
    s.arrows.find((r) => {
      if (!r.el) return false
      for (let d = 10; d < LONG * scale; d += 9) if (hypot(r.x - cos(r.a) * d - x, r.y - sin(r.a) * d - y) < 13) return true
      return false
    })
  const onBow = (x: number, y: number) => {
    const [bx, by] = at()
    return hypot(x - bx, y - by) < 78 * scale
  }

  const shoot = (vx: number, vy: number) => {
    const [bx, by] = at()
    if (s.arrows.length >= 10) s.arrows.shift()
    const a = atan2(vy, vx)
    const tip = LONG * 0.8 * scale
    s.arrows.push({ x: bx + cos(a) * tip, y: by + sin(a) * tip, vx, vy, a, el: null, ex: 0, ey: 0, age: 0 })
    s.load = 0.45
  }
  const burst = (x: number, y: number) => {
    for (let i = 0; i < hearts; i++) s.bits.push({ x, y, vx: rand(-230, 170), vy: rand(-330, -40), r: rand(4, 10), life: rand(0.8, 1.5) })
    s.bits = s.bits.slice(-80)
  }
  const list = () => {
    const canvas = ref.current
    if (!canvas) return []
    const o = canvas.getBoundingClientRect()
    return [...(canvas.parentElement?.querySelectorAll(targets) ?? [])].map((el) => {
      const r = el.getBoundingClientRect()
      return { el, l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }
    })
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (!w) return false // hidden for now
    s.w = w
    s.h = h
    const [bx, by] = at()
    const px = pointer.x - bx
    const py = pointer.y - by
    if (pointer.down && !s.down) {
      const old = stuck(pointer.x, pointer.y)
      if (old) {
        // out it comes, and falls
        old.el = null
        old.age = -1
        old.vx = -cos(old.a) * 190
        old.vy = -170
      } else if (s.load <= 0) s.held = onBow(pointer.x, pointer.y)
    }
    if (s.held) {
      const d = hypot(px, py)
      s.pull = clamp(d - 8, 0, PULL * scale)
      if (d > 12) s.a = atan2(-py, -px)
      if (!pointer.down) {
        s.held = false
        const power = s.pull / (PULL * scale)
        // a small tug just twangs the string
        if (power > 0.16) shoot(cos(s.a) * FAST * (0.35 + power * 0.65), sin(s.a) * FAST * (0.35 + power * 0.65))
        s.dpull = -power * 900
      }
    } else {
      s.dpull += (-s.pull * 1500 - s.dpull * 13) * dt
      s.pull = reduced ? 0 : s.pull + s.dpull * dt
    }
    s.down = pointer.down
    s.load = max(0, s.load - (reduced ? 1 : dt))

    /* arrows */
    const rects = list()
    let busy = s.held || s.load > 0 || abs(s.pull) > 0.3 || abs(s.dpull) > 4
    for (let i = s.arrows.length - 1; i >= 0; i--) {
      const r = s.arrows[i]
      if (r.el) {
        r.age += dt
        const b = rects.find((o) => o.el === r.el)
        if (!b) {
          s.arrows.splice(i, 1)
          continue
        }
        r.x = b.l + r.ex
        r.y = b.t + r.ey
        if (r.age < 1.3) busy = true
        continue
      }
      busy = true
      const steps = reduced ? 400 : 4
      const q = reduced ? 1 / 120 : dt / 4
      for (let k = 0; k < steps && !r.el; k++) {
        r.vy += G * (r.age < 0 ? 2 : 1) * q
        r.x += r.vx * q
        r.y += r.vy * q
        if (r.age < 0) {
          r.a += 5 * q
          continue
        }
        r.a = atan2(r.vy, r.vx)
        const hit = rects.find((o) => r.x > o.l && r.x < o.r && r.y > o.t && r.y < o.b)
        if (!hit) continue
        // buried a little way in, wherever it struck
        r.x += cos(r.a) * 9
        r.y += sin(r.a) * 9
        r.el = hit.el
        r.ex = r.x - hit.l
        r.ey = r.y - hit.t
        r.age = reduced ? 2 : 0
        if (!reduced) {
          burst(r.x, r.y)
          const kx = clamp(r.vx * 0.012, -12, 12)
          hit.el.animate?.([{ transform: 'none' }, { transform: `translate(${kx}px,${clamp(r.vy * 0.01, -7, 7)}px) rotate(${kx * 0.16}deg)` }, { transform: `translate(${-kx * 0.35}px,0)` }, { transform: 'none' }], { duration: 420, easing: 'ease-out' })
        }
        onHit?.(hit.el)
      }
      if (!r.el && (r.y > h + 90 || r.x > w + 90 || r.x < -90)) s.arrows.splice(i, 1)
    }

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    if (s.held && s.pull > 16) {
      // where it will go
      const v = FAST * (0.35 + (s.pull / (PULL * scale)) * 0.65)
      ctx.fillStyle = heartColor
      for (let i = 1; i < 11; i++) {
        const t = 0.07 + i * 0.042
        ctx.globalAlpha = 0.8 - i * 0.07
        ctx.beginPath()
        ctx.arc(bx + cos(s.a) * v * t, by + sin(s.a) * v * t + (G * t * t) / 2, 3.4 - i * 0.16, 0, TAU)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    ctx.save()
    ctx.translate(bx, by)
    ctx.scale(scale, scale)
    ctx.rotate(s.a)
    bow(ctx, bowColor, s.pull / scale, heartColor)
    if (s.load <= 0) {
      ctx.translate(LONG * 0.8 - max(0, s.pull / scale), 0)
      arrow(ctx, heartColor)
    }
    ctx.restore()
    for (const r of s.arrows) {
      ctx.save()
      ctx.translate(r.x, r.y)
      // it quivers about its point
      ctx.rotate(r.a + (r.el ? sin(r.age * 48) * 0.13 * exp(-r.age * 4.2) : 0))
      ctx.scale(scale, scale)
      if (r.el) {
        ctx.beginPath()
        ctx.rect(-120, -30, 108, 60)
        ctx.clip()
      }
      arrow(ctx, heartColor)
      ctx.restore()
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.life -= dt
      if (b.life <= 0) {
        s.bits.splice(i, 1)
        continue
      }
      busy = true
      b.vx *= exp(-2 * dt)
      b.vy = b.vy * exp(-2 * dt) + 90 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.save()
      ctx.globalAlpha = min(1, b.life * 2)
      ctx.translate(b.x + sin(b.life * 7 + b.r) * 4, b.y)
      ctx.rotate(sin(b.life * 5 + b.r) * 0.35)
      heart(ctx, b.r)
      ctx.fillStyle = heartColor
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.45)'
      ctx.beginPath()
      ctx.arc(-b.r * 0.42, -b.r * 0.35, b.r * 0.2, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    return reduced ? s.arrows.some((r) => !r.el) : busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, (x, y) => onBow(x, y) || stuck(x, y), enabled)

  /** For the keyboard: aim at each target in turn. */
  const auto = () => {
    const all = list()
    const o = all[s.turn++ % (all.length || 1)]
    if (!o || s.load > 0) return
    const [bx, by] = at()
    const dx = (o.l + o.r) / 2 - bx
    const dy = (o.t + o.b) / 2 - by
    const T = max(0.3, hypot(dx, dy) / 900)
    const vy = (dy - (G * T * T) / 2) / T
    s.a = atan2(vy, dx / T)
    s.dpull = -800
    shoot(dx / T, vy)
    wake()
  }

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Shoot an arrow"
          onClick={auto}
          style={{ position: 'absolute', left: `calc(${bowX * 100}% - 50px)`, top: `calc(${bowY * 100}% - 50px)`, width: 100, height: 100, border: 0, borderRadius: 50, background: 'none', pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}

function heart(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath()
  ctx.moveTo(0, r)
  ctx.bezierCurveTo(-r * 1.7, -r * 0.2, -r * 0.9, -r * 1.35, 0, -r * 0.45)
  ctx.bezierCurveTo(r * 0.9, -r * 1.35, r * 1.7, -r * 0.2, 0, r)
}

/** The arrow points along x, with its tip at the origin. */
function arrow(ctx: CanvasRenderingContext2D, color: string) {
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#8a5a2c'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-LONG, 0)
  ctx.lineTo(-12, 0)
  ctx.stroke()
  ctx.strokeStyle = '#e4bd84'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-LONG, -0.8)
  ctx.lineTo(-12, -0.8)
  ctx.stroke()
  // feathers
  for (const k of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(-LONG + 26, 0)
    ctx.quadraticCurveTo(-LONG + 16, k * 11, -LONG - 5, k * 12)
    ctx.lineTo(-LONG + 3, 0)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = k < 0 ? 'rgba(255,255,255,.4)' : 'rgba(90,0,40,.25)'
    ctx.fill()
  }
  // a heart for a head
  ctx.save()
  ctx.translate(-9, 0)
  ctx.rotate(-PI / 2)
  heart(ctx, 10)
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createLinearGradient(-9, -9, 9, 9)
  g.addColorStop(0, 'rgba(255,255,255,.1)')
  g.addColorStop(0.5, 'rgba(90,0,40,0)')
  g.addColorStop(1, 'rgba(90,0,40,.45)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.65)'
  ctx.beginPath()
  ctx.ellipse(4.5, -5, 2.6, 1.5, 0.6, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** The bow, gripped at the origin and aimed along x. */
function bow(ctx: CanvasRenderingContext2D, color: string, pull: number, ribbon: string) {
  const back = max(0, pull)
  const tx = -14 - back * 0.2
  const ty = 66 - back * 0.13
  ctx.strokeStyle = 'rgba(255,250,235,.95)'
  ctx.lineWidth = 1.6
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(tx, -ty)
  ctx.lineTo(-14 - pull, 0)
  ctx.lineTo(tx, ty)
  ctx.stroke()
  for (const k of [-1, 1]) {
    const limb = () => {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(4, k * 12, 24, k * 20, 17, k * 40)
      ctx.quadraticCurveTo(10, k * 58, tx, k * ty)
      // the tip curls forward
      ctx.quadraticCurveTo(tx - 7, k * (ty + 7), tx + 2, k * (ty + 11))
      ctx.quadraticCurveTo(tx + 9, k * (ty + 10), tx + 6, k * (ty + 4))
    }
    limb()
    ctx.lineWidth = 9
    ctx.strokeStyle = 'rgba(70,35,0,.65)'
    ctx.stroke()
    ctx.lineWidth = 6.5
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.save()
    ctx.translate(-1, -1.2)
    limb()
    ctx.lineWidth = 1.8
    ctx.strokeStyle = 'rgba(255,255,255,.7)'
    ctx.stroke()
    ctx.restore()
  }
  ctx.lineCap = 'butt'
  ctx.lineWidth = 11
  ctx.strokeStyle = ribbon
  ctx.beginPath()
  ctx.moveTo(1, -12)
  ctx.quadraticCurveTo(-2, 0, 1, 12)
  ctx.stroke()
  ctx.lineWidth = 1.4
  ctx.strokeStyle = 'rgba(80,0,30,.4)'
  ctx.beginPath()
  for (let i = -8; i <= 8; i += 4) {
    ctx.moveTo(-6, i - 1.5)
    ctx.lineTo(6, i + 1.5)
  }
  ctx.stroke()
}

/** A press that lands on the toy is the toy's: no text selection, no scrolling, no click on what is underneath. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart', 'click'] as const
    let shown = ''
    let mine = false
    const on = (e: MouseEvent | TouchEvent) => {
      if (e.type === 'click') {
        if (mine && e.detail) {
          e.preventDefault()
          e.stopPropagation()
        }
        mine = false
        return
      }
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if ((mine = !!over && !isCovered(e, canvas))) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, on, { capture: true, passive: false })
    return () => {
      for (const type of events) window.removeEventListener(type, on, true)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
