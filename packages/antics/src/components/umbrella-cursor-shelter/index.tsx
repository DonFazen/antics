import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface UmbrellaCursorShelterProps extends AnticProps {
  /** What is out in the rain. */
  children?: ReactNode
  /** How hard it rains, 0 (dry) to 3. Default 1. */
  rain?: number
  /** Half the width of the umbrella in px. Default 78. */
  size?: number
  /** Sideways wind, -1 to 1. Default 0.15. */
  wind?: number
  /** The two colours of the panels. */
  umbrellaColors?: string[]
  /** Colour of the rain. Default `"#8cc4ff"`. */
  rainColor?: string
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  /** Falling rain is a streak, everything else is a bead. */
  bead: boolean
}

const { min, max, abs, sin, cos, sqrt, PI } = Math
const TOP = 170
const SIDE = 40
const BELOW = 20
const COLORS = ['#ff4d5e', '#fff3e4']

/**
 * It is raining on your card, and the cursor carries an umbrella. Rain bursts
 * on the canopy and runs off the rim, and whatever is underneath stays dry.
 * Click to twirl it and fling the water off; yank it down hard and it blows
 * inside out.
 */
export function UmbrellaCursorShelter({
  children,
  rain = 1,
  size = 78,
  wind = 0.15,
  umbrellaColors = COLORS,
  rainColor = '#8cc4ff',
  className,
  style,
  ...schedule
}: UmbrellaCursorShelterProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    drops: [] as Drop[],
    /** Water lying on the top edge, one value every 6 px. */
    wet: new Float32Array(0),
    spawn: 0,
    /** Hand position, and the lean, spin and inside-out of the canopy. */
    x: NaN,
    y: 0,
    vx: 0,
    vy: 0,
    lean: 0,
    spin: 0,
    dspin: 0,
    flip: 0,
    dflip: 0,
    blown: 0,
    load: 0,
    was: false,
  }).current

  /** Point of the canopy at `u` (-1..1 across), in canvas space. */
  const dome = (u: number): [number, number] => {
    const x = u * size
    const y = -size * 0.98 - (sqrt(max(0, 1 - u * u)) * 0.62 - 0.08) * size * (1 - s.flip * 1.7) - abs(u) * s.flip * size * 0.1
    return [s.x + x * cos(s.lean) - y * sin(s.lean), s.y + x * sin(s.lean) + y * cos(s.lean)]
  }
  const grab = (x: number, y: number) => abs(x - s.x) < size && y > s.y - size * 1.7 && y < s.y + 24

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    const right = w - SIDE
    const floor = h - BELOW
    if (right <= SIDE) return false
    const n = Math.ceil((w - SIDE * 2) / 6) + 1
    if (s.wet.length !== n) {
      s.wet = new Float32Array(n).fill(3)
      s.x = NaN
    }
    if (s.x !== s.x) {
      s.x = SIDE + (w - SIDE * 2) * 0.68
      s.y = TOP + 36
    }

    /* the hand: a stiff, well damped spring to the cursor */
    if (reduced) {
      if (p.inside) [s.x, s.y] = [p.x, p.y]
      s.lean = s.spin = s.flip = 0
    } else {
      const steps = max(1, Math.ceil(dt / 0.008))
      const q = dt / steps
      for (let i = 0; i < steps; i++) {
        if (p.inside) {
          s.vx += ((p.x - s.x) * 900 - s.vx * 52) * q
          s.vy += ((p.y - s.y) * 900 - s.vy * 52) * q
        } else {
          s.vx *= 1 - 12 * q
          s.vy *= 1 - 12 * q
        }
        s.x = clamp(s.x + s.vx * q, 10, w - 10)
        s.y = clamp(s.y + s.vy * q, 30, h)
        s.lean += (clamp(s.vx * 0.00055 - wind * 0.35, -0.6, 0.6) - s.lean) * min(1, q * 11)
        s.dspin += (-s.dspin * 1.6 + s.vx * 0.012) * q
        s.spin += s.dspin * q
        // it stays blown for a moment, then snaps back with a wobble
        s.blown = max(0, s.blown - q)
        s.dflip += ((+(s.blown > 0) - s.flip) * 420 - s.dflip * 17) * q
        s.flip += s.dflip * q
      }
      if (s.vy > 1000 && s.flip < 0.3 && !s.blown) {
        s.blown = 1.1
        fling(14)
      }
    }
    if (p.down && !s.was && p.inside) {
      s.dspin += (p.x < s.x - 1 ? -1 : 1) * 22
      fling(24)
      s.blown = 0
    }
    s.was = p.down

    /** Shake water off the rim. */
    function fling(k: number) {
      if (reduced) return
      for (let i = 0; i < k && s.drops.length < 320; i++) {
        const u = rand(-1, 1)
        const [x, y] = dome(u)
        s.drops.push({ x, y, vx: u * rand(260, 520) + s.vx * 0.3, vy: -rand(40, 330) * (1.3 - abs(u)), bead: true })
      }
      s.load = 0
    }

    /* rain */
    if (!reduced) {
      s.spawn += dt * rain * w * 0.28
      while (s.spawn > 1) {
        s.spawn--
        if (s.drops.length < 320) s.drops.push({ x: rand(-40, w + 40), y: -20, vx: wind * 420, vy: rand(620, 800), bead: false })
      }
    }
    const burst = (x: number, y: number, k: number, power: number) => {
      while (k-- > 0 && s.drops.length < 320) s.drops.push({ x, y, vx: rand(-1, 1) * power, vy: -rand(0.4, 1.2) * power, bead: true })
    }
    s.drops = s.drops.filter((d) => {
      if (reduced) return false
      const y0 = d.y
      if (d.bead) d.vy += 1100 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (d.vy > 0) {
        const u = ((d.x - s.x) * cos(s.lean) + (d.y - s.y) * sin(s.lean) + sin(s.lean) * size) / size
        if (abs(u) < 1) {
          const [, cy] = dome(u)
          if (y0 <= cy + 8 && d.y >= cy) {
            if (!d.bead) {
              burst(d.x, cy - 2, 2, 90)
              s.load = min(1, s.load + 0.03)
            }
            return false
          }
        }
      }
      if (d.x > SIDE && d.x < right && y0 <= TOP && d.y >= TOP) {
        const i = clamp(Math.round((d.x - SIDE) / 6), 0, n - 1)
        s.wet[i] = min(5, s.wet[i] + (d.bead ? 0.3 : 0.9))
        if (!d.bead) burst(d.x, TOP - s.wet[i], 2, 75)
        return false
      }
      return d.y < (d.x > SIDE && d.x < right ? floor : h + 10)
    })
    // water runs off both ends of the rim, faster the wetter the canopy is
    for (const u of [-1, 1]) {
      if (!reduced && rand() < dt * 26 * s.load * (u * s.lean > -0.1 ? 1 : 0.3)) {
        const [x, y] = dome(u * 0.99)
        s.drops.push({ x: x + rand(-3, 3), y: y + 3, vx: s.vx * 0.1, vy: 40, bead: true })
      }
    }
    s.load = max(0, s.load - dt * 0.12)

    /* the film of water on the top edge spreads, and dries where it is sheltered */
    for (let i = 0; i < n; i++) {
      const dry = abs(SIDE + i * 6 - s.x) < size * 0.9 && s.y - size < TOP
      s.wet[i] = max(0, s.wet[i] - dt * (dry ? 4 : 0.5))
      if (i) {
        const d = (s.wet[i - 1] - s.wet[i]) * min(1, dt * 8)
        s.wet[i] += d
        s.wet[i - 1] -= d
      }
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    ctx.strokeStyle = ctx.fillStyle = rainColor
    ctx.globalAlpha = 0.55
    ctx.beginPath()
    ctx.moveTo(SIDE + 6, TOP + 1)
    for (let i = 0; i < n; i++) ctx.lineTo(min(right - 6, SIDE + 6 + i * 6), TOP + 1 - s.wet[i])
    ctx.lineTo(right - 6, TOP + 1)
    ctx.fill()
    ctx.globalAlpha = 0.6
    ctx.lineWidth = 1.7
    ctx.beginPath()
    for (const d of s.drops) {
      if (d.bead) continue
      ctx.moveTo(d.x, d.y)
      ctx.lineTo(d.x - d.vx * 0.022, d.y - d.vy * 0.022)
    }
    ctx.stroke()
    ctx.globalAlpha = 0.95
    ctx.beginPath()
    for (const d of s.drops) {
      if (!d.bead) continue
      ctx.moveTo(d.x + 1.9, d.y)
      ctx.arc(d.x, d.y, 1.9, 0, 7)
    }
    ctx.fill()
    ctx.globalAlpha = 1

    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.lean)
    canopy(ctx, size, s.spin, clamp(s.flip, -0.25, 1.15), umbrellaColors)
    ctx.restore()

    const calm = abs(s.vx) + abs(s.vy) + abs(s.dspin) + abs(s.flip) * 9 + abs(s.dflip) < 0.5
    return !reduced && (rain > 0 || !calm || s.drops.length > 0)
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // On touch screens the umbrella is dragged; anywhere else the page scrolls as usual.
  useEffect(() => {
    if (!enabled) return
    const press = (e: TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const r = ref.current!.getBoundingClientRect()
      if (grab(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top)) e.preventDefault()
    }
    addEventListener('touchstart', press, { passive: false })
    return () => removeEventListener('touchstart', press)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** The umbrella, with the hand at (0, 0). `spin` turns the panels, `flip` blows it inside out. */
function canopy(ctx: CanvasRenderingContext2D, r: number, spin: number, flip: number, colors: string[]) {
  const base = -r * 0.98
  const tip = base - r * 0.62 * (1 - flip * 1.35)
  const rim = base - flip * r * 0.72
  const g = ctx.createLinearGradient(-2.5, 0, 2.5, 0)
  g.addColorStop(0, '#f3f5fa')
  g.addColorStop(1, '#8b93a5')
  ctx.strokeStyle = g
  ctx.lineWidth = r * 0.055
  ctx.beginPath()
  ctx.moveTo(0, tip - r * 0.12)
  ctx.lineTo(0, -4)
  ctx.stroke()
  // crook of the handle
  ctx.strokeStyle = '#8a5630'
  ctx.lineWidth = r * 0.1
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.2)
  ctx.lineTo(0, r * 0.06)
  ctx.arc(r * 0.12, r * 0.06, r * 0.12, PI, 0, true)
  ctx.stroke()

  const N = 8
  const step = (PI * 2) / N
  const edge = (a: number): [number, number] => [sin(a) * r, rim + cos(a) * r * 0.1]
  const panel = (k: number, back: boolean) => {
    const a0 = spin + k * step
    const mid = cos(a0 + step / 2)
    if (back !== mid < 0) return
    const [x0, y0] = edge(a0)
    const [x1, y1] = edge(a0 + step)
    const bulge = (x: number): [number, number] => [x * 0.86, tip + (rim - tip) * 0.12]
    ctx.beginPath()
    ctx.moveTo(0, tip)
    ctx.quadraticCurveTo(...bulge(x0), x0, y0)
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - r * 0.1 * (back ? 0.4 : 1), x1, y1)
    ctx.quadraticCurveTo(...bulge(x1), 0, tip)
    ctx.fillStyle = colors[k % (colors.length || 1)] ?? COLORS[k % 2]
    ctx.fill()
    ctx.fillStyle = back ? 'rgba(15,8,40,.5)' : `rgba(20,8,50,${clamp(0.05 + sin(a0 + step / 2) * 0.24, 0, 0.4)})`
    ctx.fill()
    ctx.strokeStyle = 'rgba(30,12,50,.28)'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }
  for (let k = 0; k < N; k++) panel(k, true)
  for (let k = 0; k < N; k++) panel(k, false)
  if (flip < 0.5) {
    ctx.strokeStyle = 'rgba(255,255,255,.5)'
    ctx.lineWidth = r * 0.045
    ctx.beginPath()
    ctx.moveTo(-r * 0.68, base - r * 0.32)
    ctx.quadraticCurveTo(-r * 0.52, base - r * 0.48, -r * 0.3, base - r * 0.55)
    ctx.stroke()
  }
  ctx.fillStyle = '#e8ecf5'
  ctx.beginPath()
  ctx.arc(0, tip - r * 0.12, r * 0.045, 0, 7)
  ctx.fill()
}
