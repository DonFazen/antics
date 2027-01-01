import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SufganiyahJamFillProps extends AnticProps {
  /** Progress, 0 to 100. Fills the doughnut on its own; at 100 it squirts. Pressing adds more. */
  value?: number
  /** Width of the doughnut in px. Default 220. */
  size?: number
  /** Colour of the jam. Default strawberry. */
  jamColor?: string
  /** Colour of the crust. Default golden brown. */
  crustColor?: string
  /** Colour of the piping bag. Default blue. */
  bagColor?: string
  /** How fast pressing fills it. Default 1. */
  speed?: number
  /** Called when it is too full and squirts. */
  onSquirt?: () => void
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Seconds since it hit the "glass" and began to run, or 0 while flying. */
  stuck: number
  /** Seconds of flight before it sticks. */
  fly: number
}
interface Grain {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

const { sin, cos, min, max, abs, exp, sqrt, PI } = Math
const SIDE = 46
const ABOVE = 0.62 // room for the piping bag, in doughnut widths
const BELOW = 40
const TOP = 56 // for the bag to be blown up into
const BURST = 1.22

/** Height of the top of the bun at x, both -1 to 1, in half widths. */
const crown = (x: number) => -0.74 * (1 - abs(clamp(x, -1, 1)) ** 2.6) ** 0.5

/**
 * A jam doughnut cut in half, with a piping bag stuck in the top. Press and
 * hold to squeeze jam in: the pool rises, the dough swells, and when it is
 * too full it squirts everywhere. Shake the cursor above it for sugar.
 */
export function SufganiyahJamFill({
  value = 0,
  size = 220,
  jamColor = '#d3123c',
  crustColor = '#c9782c',
  bagColor = '#4f8fd6',
  speed = 1,
  onSquirt,
  className,
  style,
  ...schedule
}: SufganiyahJamFillProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    /** Jam shown, and how much was pressed in on top of `value`. */
    fill: 0.3,
    extra: 0,
    /** Squash of the bun and its speed. */
    sq: 0,
    dsq: 0,
    /** Slosh of the jam. */
    tilt: 0,
    dtilt: 0,
    /** How hard the bag is being squeezed, and how far it has been blown off. */
    grip: 0,
    bag: 0,
    dbag: 0,
    full: false,
    key: false,
    down: false,
    held: false,
    drops: [] as Drop[],
    falling: [] as Grain[],
    /** Sugar lying on the bun: x across, and depth. */
    sugar: Array.from({ length: 90 }, () => [rand(-0.8, 0.8), rand(0, 0.2), rand(0.7, 1.7)]),
  }).current
  const R = size / 2

  const hit = (x: number, y: number) => {
    const u = (x - SIDE - R) / R
    const v = (y - TOP - size * ABOVE - R * 0.8) / R
    return (abs(u) < 1.02 && abs(v) < 0.8) || (abs(u) < 0.42 && v > -2 && v < 0)
  }

  const squirt = () => {
    s.extra = 0
    s.dbag = -900
    s.dsq = -9
    for (let i = 0; i < 46; i++) {
      if (s.drops.length > 60) s.drops.shift()
      const a = -PI / 2 + rand(-0.85, 0.85)
      const v = rand(260, 760)
      s.drops.push({ x: rand(-4, 4), y: -R * 0.72, vx: cos(a) * v, vy: sin(a) * v, r: rand(2.5, 9), stuck: 0, fly: rand(0.25, 1.1) })
    }
    // it blows some of the sugar off
    s.sugar = s.sugar.filter((g) => abs(g[0]) > 0.3)
    onSquirt?.()
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const cx = SIDE + R
    const cy = TOP + size * ABOVE + R * 0.8
    const px = pointer.x - cx
    const py = pointer.y - cy
    if (pointer.down && !s.down) s.held = hit(pointer.x, pointer.y)
    if (!pointer.down) s.held = false
    s.down = pointer.down
    const squeeze = s.held || s.key

    /* jam in */
    const base = clamp(value / 100, 0, 1)
    if (squeeze) s.extra = min(BURST - base + 0.01, s.extra + dt * 0.6 * speed)
    // past full it keeps creeping up by itself: the dough cannot hold it
    else if (s.extra && base + s.extra > 1.02) s.extra += dt * 0.16
    const want = base + s.extra
    s.fill = reduced ? want : lerp(s.fill, want, 1 - exp(-9 * dt))
    if (s.extra && want >= BURST) squirt()
    if (base >= 1 !== s.full) {
      s.full = base >= 1
      if (s.full) squirt()
    }
    const over = clamp((s.fill - 1) / (BURST - 1), 0, 1)

    /* wobble */
    if (!reduced) {
      const rest = (squeeze ? 0.055 : 0) + over * 0.07 + (over > 0.4 ? sin(t * 46) * 0.014 * over : 0)
      s.dsq += ((rest - s.sq) * 330 - s.dsq * 9) * dt
      s.sq = clamp(s.sq + s.dsq * dt, -0.14, 0.2)
      const push = !s.held && abs(px) < R && abs(py) < R * 0.8 ? clamp(pointer.vx, -900, 900) * 0.006 : 0
      s.dtilt += (-s.tilt * 120 - s.dtilt * 3.4 + push * 9 + (squeeze ? sin(t * 9) * 5 : 0)) * dt
      s.tilt = clamp(s.tilt + s.dtilt * dt, -0.35, 0.35)
      s.dbag += (-s.bag * 90 - s.dbag * 9) * dt
      s.bag = min(0, s.bag + s.dbag * dt)
    }
    s.grip = lerp(s.grip, squeeze ? 1 : 0, reduced ? 1 : 1 - exp(-14 * dt))

    /* sugar: shake above the bun */
    const speedNow = abs(pointer.vx) + abs(pointer.vy)
    if (!reduced && !s.held && pointer.inside && abs(px) < R * 1.1 && py < -R * 0.6 && speedNow > 260 && s.falling.length < 110) {
      for (let i = 0; i < min(5, speedNow / 260); i++) s.falling.push({ x: px + rand(-14, 14), y: py + rand(0, 8), vx: pointer.vx * 0.06 + rand(-24, 24), vy: rand(20, 90), r: rand(0.8, 2) })
    }

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(cx, cy + R * 0.74)
    ctx.fillStyle = 'rgba(0,0,0,.3)'
    ctx.beginPath()
    ctx.ellipse(0, R * 0.02, R * 0.86, R * 0.09, 0, 0, TAU)
    ctx.fill()
    // it squashes down onto the plate
    ctx.scale(1 + s.sq, 1 - s.sq * 0.8)
    ctx.translate(0, -R * 0.74)
    ctx.save()
    ctx.scale(R, R)
    bun(ctx, crustColor, jamColor, clamp(s.fill, 0, 1), over, s.tilt, t)
    ctx.restore()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    for (const g of s.sugar) {
      const x = g[0] * R
      const y = (crown(g[0]) + g[1]) * R
      ctx.moveTo(x + g[2], y)
      ctx.arc(x, y, g[2], 0, TAU)
    }
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.translate(cx, cy)
    // piping bag
    ctx.save()
    ctx.translate(0, -R * 0.7 + s.bag)
    ctx.rotate(0.16 + s.bag * 0.004)
    ctx.scale(R / 110, R / 110)
    bag(ctx, bagColor, jamColor, s.grip)
    ctx.restore()

    ctx.fillStyle = '#fff'
    ctx.beginPath()
    for (let i = s.falling.length - 1; i >= 0; i--) {
      const g = s.falling[i]
      g.vy += 300 * dt
      g.x += g.vx * dt
      g.y += g.vy * dt
      const u = g.x / R
      if (abs(u) < 0.92 && g.y > crown(u) * R) {
        if (s.sugar.length < 320) s.sugar.push([u, rand(0, 0.24) * (1 - abs(u) * 0.5), g.r])
        s.falling.splice(i, 1)
      } else if (g.y > R * 0.95) s.falling.splice(i, 1)
      else {
        ctx.moveTo(g.x + g.r, g.y)
        ctx.arc(g.x, g.y, g.r, 0, TAU)
      }
    }
    ctx.fill()

    // jam: through the air, then splat, and down in a slow run
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const d = s.drops[i]
      if (d.stuck) d.stuck += dt
      else {
        d.vy += 1100 * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.fly -= dt
        const edge = abs(d.x) > R + SIDE - d.r * 2
        if (edge) d.x = clamp(d.x, -R - SIDE + d.r * 2, R + SIDE - d.r * 2)
        if (d.fly < 0 || edge || d.y < -cy + d.r * 2 || d.y > h - cy - d.r * 2) d.stuck = 0.001
      }
      const life = 1 - max(0, d.stuck - 1.6) / 1.2
      if (life <= 0 || reduced) {
        s.drops.splice(i, 1)
        continue
      }
      ctx.globalAlpha = life
      ctx.fillStyle = jamColor
      ctx.beginPath()
      if (!d.stuck) {
        const st = sqrt(d.vx * d.vx + d.vy * d.vy) / 900
        ctx.ellipse(d.x, d.y, d.r * (1 + st), d.r * (1 - st * 0.4), Math.atan2(d.vy, d.vx), 0, TAU)
        ctx.fill()
      } else {
        const run = min(d.r * 3.2, d.stuck * d.r * 2.2)
        ctx.ellipse(d.x, d.y, d.r * 1.35, d.r * 1.15, 0, 0, TAU)
        for (let k = 0; k < 5; k++) {
          const a = k * 1.3 + d.r
          const f = d.r * (1.5 + (k % 3) * 0.35)
          ctx.moveTo(d.x + cos(a) * f + d.r * 0.3, d.y + sin(a) * f)
          ctx.arc(d.x + cos(a) * f, d.y + sin(a) * f, d.r * 0.3, 0, TAU)
        }
        ctx.rect(d.x - d.r * 0.3, d.y, d.r * 0.6, run)
        ctx.moveTo(d.x + d.r * 0.5, d.y + run)
        ctx.arc(d.x, d.y + run, d.r * 0.5, 0, TAU)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.55)'
        ctx.beginPath()
        ctx.ellipse(d.x - d.r * 0.4, d.y - d.r * 0.45, d.r * 0.36, d.r * 0.2, -0.6, 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()
    ctx.globalAlpha = 1
    if (reduced) return squeeze
    return squeeze || over > 0.02 || s.drops.length > 0 || s.falling.length > 0 || abs(s.fill - want) > 0.002 || abs(s.dsq) + abs(s.dtilt) > 0.02 || s.bag < -0.5 || s.grip > 0.01
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useGrab(ref, hit, enabled)

  const press = (on: boolean) => {
    s.key = on
    wake()
  }
  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={{ width: size, height: size * (ABOVE + 0.8), ...style }}>
      <button
        type="button"
        aria-label="Hold to fill the doughnut with jam"
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            press(true)
          }
        }}
        onKeyUp={() => press(false)}
        onBlur={() => press(false)}
        style={{ position: 'absolute', inset: 0, top: 'auto', height: '55%', border: 0, borderRadius: '50%', background: 'none', pointerEvents: 'none' }}
      />
    </AnticHost>
  )
}

/** The cut bun, in half widths, centred on the origin. */
function bun(ctx: CanvasRenderingContext2D, crust: string, jam: string, fill: number, over: number, tilt: number, t: number) {
  const outline = (k: number) => {
    ctx.beginPath()
    for (let i = -20; i <= 20; i++) ctx.lineTo((i / 20) * k, crown(i / 20) * k)
    for (let i = 20; i >= -20; i--) ctx.lineTo((i / 20) * k, -crown(i / 20) * k * 0.97)
    ctx.closePath()
  }
  outline(1)
  ctx.fillStyle = crust
  ctx.fill()
  // darker where it met the oil, with the pale ring round the middle
  let g = ctx.createLinearGradient(0, -0.75, 0, 0.74)
  g.addColorStop(0, 'rgba(255,220,150,.3)')
  g.addColorStop(0.2, 'rgba(90,30,0,.22)')
  g.addColorStop(0.4, 'rgba(255,236,190,.75)')
  g.addColorStop(0.58, 'rgba(255,236,190,.75)')
  g.addColorStop(0.78, 'rgba(90,30,0,.25)')
  g.addColorStop(1, 'rgba(60,15,0,.5)')
  ctx.fillStyle = g
  ctx.fill()
  // the crumb
  outline(0.915)
  ctx.fillStyle = '#f7dfa8'
  ctx.fill()
  g = ctx.createRadialGradient(0, 0, 0.3, 0, 0, 0.95)
  g.addColorStop(0, 'rgba(255,250,225,.75)')
  g.addColorStop(1, 'rgba(214,150,70,.5)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.fillStyle = 'rgba(178,112,44,.34)'
  ctx.beginPath()
  for (let i = 0; i < 74; i++) {
    const a = i * 2.4
    const d = 0.52 + ((i * 37) % 100) / 285
    const x = cos(a) * d
    const y = sin(a) * d * 0.74
    const r = 0.009 + ((i * 13) % 7) * 0.0034
    ctx.moveTo(x + r * 1.7, y)
    ctx.ellipse(x, y, r * 1.7, r, a, 0, TAU)
  }
  ctx.fill()

  // the hole for the jam, and the way in from the top
  const big = 1 + over * 0.16
  ctx.beginPath()
  ctx.ellipse(0, 0.06, 0.56 * big, 0.4 * big, 0, 0, TAU)
  ctx.roundRect(-0.055, -0.76, 0.11, 0.5, 0.04)
  ctx.fillStyle = '#c98d46'
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = 'rgba(80,35,0,.35)'
  ctx.fillRect(-1, -1, 2, 2)
  const top = lerp(0.47, -0.36, fill) - over * 0.5
  ctx.fillStyle = jam
  ctx.beginPath()
  ctx.moveTo(-1, 1)
  for (let i = -10; i <= 10; i++) ctx.lineTo(i / 10, top + (tilt * i) / 14 + sin(i * 1.1 + t * 5) * abs(tilt) * 0.06)
  ctx.lineTo(1, 1)
  ctx.fill()
  g = ctx.createLinearGradient(0, top, 0, 0.5)
  g.addColorStop(0, 'rgba(255,190,190,.55)')
  g.addColorStop(0.12, 'rgba(255,120,130,.12)')
  g.addColorStop(1, 'rgba(50,0,20,.5)')
  ctx.fillStyle = g
  ctx.fill()
  // pips
  ctx.fillStyle = 'rgba(255,225,150,.6)'
  for (let i = 0; i < 16; i++) {
    const y = -0.28 + ((i * 29) % 70) / 95
    if (y > top + 0.05) ctx.fillRect(sin(i * 2.7) * 0.44, y, 0.022, 0.013)
  }
  ctx.restore()
  ctx.strokeStyle = 'rgba(255,255,255,.5)'
  ctx.lineWidth = 0.035
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.ellipse(0, 0.06, 0.47 * big, 0.32 * big, 0, 2.5, 3.5)
  ctx.stroke()
  // jam welling out of the top
  if (over > 0.25) {
    ctx.fillStyle = jam
    ctx.beginPath()
    ctx.ellipse(0, -0.73, 0.1 + over * 0.17, 0.03 + over * 0.07, 0, 0, TAU)
    ctx.fill()
  }
}

/** The piping bag, its tip at the origin, pointing down. */
function bag(ctx: CanvasRenderingContext2D, color: string, jam: string, grip: number) {
  const n = 1 - grip * 0.24
  ctx.fillStyle = '#cfd6de'
  ctx.beginPath()
  ctx.moveTo(-4, 14)
  ctx.lineTo(-13, -24)
  ctx.lineTo(13, -24)
  ctx.lineTo(4, 14)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.7)'
  ctx.fillRect(-7, -22, 4, 26)
  ctx.beginPath()
  ctx.moveTo(-14, -20)
  ctx.bezierCurveTo(-20, -44, -44 * n, -58, -33 * n, -92)
  ctx.quadraticCurveTo(-20, -108, -8, -106)
  ctx.lineTo(8, -106)
  ctx.quadraticCurveTo(20, -108, 33 * n, -92)
  ctx.bezierCurveTo(44 * n, -58, 20, -44, 14, -20)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createLinearGradient(-36, 0, 36, 0)
  g.addColorStop(0, 'rgba(0,0,30,.35)')
  g.addColorStop(0.32, 'rgba(255,255,255,.45)')
  g.addColorStop(0.6, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(0,0,30,.4)')
  ctx.fillStyle = g
  ctx.fill()
  // twisted shut
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(-8, -104)
  ctx.quadraticCurveTo(-3, -113, -17, -126)
  ctx.quadraticCurveTo(0, -118, 17, -128)
  ctx.quadraticCurveTo(3, -113, 8, -104)
  ctx.fill()
  ctx.fillStyle = jam
  ctx.fillRect(-9, -110, 18, 5)
  ctx.strokeStyle = 'rgba(0,0,30,.22)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  for (const k of [-1, 0, 1]) {
    ctx.moveTo(k * 5, -101)
    ctx.quadraticCurveTo(k * 22 * n, -78, k * 9, -30)
  }
  ctx.stroke()
}

/** A press that lands on the toy is the toy's: no text selection and no scrolling. */
function useGrab(ref: RefObject<HTMLCanvasElement | null>, hit: (x: number, y: number) => unknown, enabled: boolean) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    const root = document.documentElement
    const events = ['mousedown', 'mousemove', 'touchstart'] as const
    let shown = ''
    const on = (e: MouseEvent | TouchEvent) => {
      const p = 'touches' in e ? e.touches[0] : e
      const r = canvas.getBoundingClientRect()
      const over = latest.current(p.clientX - r.left, p.clientY - r.top) ? 'grab' : ''
      if (e.type === 'mousemove') {
        if (over !== shown) root.style.cursor = shown = over
      } else if (over && !isCovered(e, canvas)) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, on, { passive: false })
    return () => {
      for (const type of events) window.removeEventListener(type, on)
      if (shown) root.style.cursor = ''
    }
  }, [enabled, ref])
}
