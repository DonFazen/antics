import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface SprinklerArcLawnProps extends AnticProps {
  /** The card with the lawn on top. */
  children?: ReactNode
  /** Is the water running to begin with. Default true. */
  running?: boolean
  /** Water pressure, 0.5 to 1.5. Default 1. */
  pressure?: number
  /** How fast things grow, 0.3 to 4. Default 1. */
  growth?: number
  /** Where the sprinkler stands along the top, 0 (left) to 1 (right). Default 0.5. */
  position?: number
  /** Grass colour. Default `"#58b947"`. */
  grass?: string
  /** Water colour. Default `"#8fd4ff"`. */
  water?: string
  /** Flower colours, used in turn. */
  flowerColors?: string[]
  /** Called when the whole lawn is in bloom. */
  onBloom?: () => void
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** A splash bead: it no longer waters anything. */
  bead: boolean
}

const { min, max, abs, hypot, sin, cos, atan2, sqrt, PI } = Math
const TOP = 250
const SIDE = 50
const BELOW = 30
const SLOT = 21 // px between flowers
const G = 620
const FLOWERS = ['#ff6fa3', '#ffd23f', '#ff8a4c', '#b98cff', '#ffffff']
const RAINBOW = ['255,90,90', '255,170,60', '255,235,90', '110,220,120', '90,170,255', '175,120,255']

/**
 * A sprinkler waters the lawn on top of your card. Take hold of it to aim the
 * jet: wherever the water lands, grass shoots up and flowers open. Get the
 * whole lawn blooming and a rainbow comes out. Tap the sprinkler to turn the
 * water off and on.
 */
export function SprinklerArcLawn({
  children,
  running = true,
  pressure = 1,
  growth = 1,
  position = 0.5,
  grass = '#58b947',
  water = '#8fd4ff',
  flowerColors = FLOWERS,
  onBloom,
  className,
  style,
  ...schedule
}: SprinklerArcLawnProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    drops: [] as Drop[],
    /** Growth per slot, 0..1. */
    lawn: [] as number[],
    on: running,
    start: running,
    a: -0.5,
    dir: 1,
    power: 0.8,
    spawn: 0,
    held: false,
    moved: false,
    was: false,
    px: 0,
    py: 0,
    cx: 0,
    lx: 0,
    ly: 0,
    bow: 0,
    told: false,
  }).current
  const HEAD = 34 // the nozzle's pivot above the lawn
  const near = (x: number, y: number) => hypot(x - s.cx, y - TOP + HEAD * 0.8) < 32

  const draw = ({ ctx, w, h, dt, t, pointer: p, reduced }: Frame) => {
    const right = w - SIDE
    const span = right - SIDE
    if (span < 40) return false
    const n = max(2, Math.floor(span / SLOT))
    if (s.lawn.length !== n) s.lawn = Array.from({ length: n }, (_, i) => (i % 7 === 2 ? 0.95 : 0.12 + 0.1 * abs(sin(i * 2.7))))
    if (running !== s.start) s.on = s.start = running
    const cx = (s.cx = SIDE + 24 + (span - 48) * position)
    const py = TOP - HEAD
    const slot = (i: number) => SIDE + ((i + 0.5) * span) / n

    /* hold it to aim, tap it to turn it off */
    if (p.down && !s.was && near(p.x, p.y)) {
      s.held = true
      s.moved = false
      s.px = p.x
      s.py = p.y
    }
    if (s.held && hypot(p.x - s.px, p.y - s.py) > 8) {
      s.moved = true
      s.on = true
    }
    if (!p.down && s.held) {
      s.held = false
      if (!s.moved) s.on = !s.on
    }
    s.was = p.down

    let turning = false
    if (s.held && s.moved) {
      const want = clamp(atan2(p.x - cx, max(4, py - p.y)), -1.45, 1.45)
      const k = reduced ? 1 : min(1, dt * 18)
      s.a += (want - s.a) * k
      s.power += (clamp(hypot(p.x - cx, p.y - py) / 170, 0.35, 1.15) - s.power) * k
      turning = true
    } else if (s.on && !reduced) {
      // tick, tick, tick, across and back
      s.a += s.dir * dt * (0.42 + 0.4 * max(0, sin(t * 26)))
      if (abs(s.a) > 0.95) s.dir = s.a > 0 ? -1 : 1
      s.power += (0.82 + 0.18 * sin(t * 0.7) - s.power) * min(1, dt * 2)
    }
    const speed = sqrt(G * min(span * 0.56, 300)) * s.power * pressure
    const nx = cx + sin(s.a) * 21
    const ny = py - cos(s.a) * 21

    if (s.on && !reduced) {
      s.spawn += dt * 95
      while (s.spawn > 1) {
        s.spawn--
        if (s.drops.length > 230) continue
        const v = speed * rand(0.8, 1.04)
        const a = s.a + rand(-0.055, 0.055)
        const back = rand(0, dt)
        s.drops.push({ x: nx + sin(a) * v * back, y: ny - cos(a) * v * back, vx: sin(a) * v, vy: -cos(a) * v, r: rand(1.1, 2.7), bead: false })
      }
    }
    const feed = (x: number, amount: number) => {
      const i = clamp(Math.floor(((x - SIDE) / span) * n), 0, n - 1)
      for (const [k, f] of [[i, 1], [i - 1, 0.4], [i + 1, 0.4]]) if (s.lawn[k] < 1) s.lawn[k] = min(1, s.lawn[k] + amount * f * growth)
    }
    if (reduced && s.held && s.moved) feed(cx + (p.x - cx) * 1.6, 0.05)

    /* a finger in the jet turns it to mist */
    const mx = p.x - s.lx
    const my = p.y - s.ly
    const l2 = mx * mx + my * my || 1
    s.drops = s.drops.filter((d) => {
      if (reduced) return false
      d.vy += G * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (!d.bead && p.inside && !s.held && p.y < TOP - 6) {
        const u = l2 < 2e5 ? clamp(((d.x - s.lx) * mx + (d.y - s.ly) * my) / l2, 0, 1) : 1
        const dx = d.x - s.lx - mx * u
        const dy = d.y - s.ly - my * u
        const r = hypot(dx, dy)
        if (r < 15) {
          const v = rand(60, 190)
          d.vx = (dx / (r + 0.1)) * v + p.vx * 0.12
          d.vy = (dy / (r + 0.1)) * v - 60
          d.r *= 0.7
          d.bead = true
        }
      }
      if (d.vy > 0 && d.y > TOP - 5 && d.x > SIDE && d.x < right) {
        if (d.bead) return false
        feed(d.x, 0.014)
        d.bead = true
        d.r *= 0.6
        d.vx = rand(-50, 50)
        d.vy = -rand(40, 110)
        d.y = TOP - 6
      }
      return d.y < h
    })
    s.lx = p.x
    s.ly = p.y

    // dry ground slowly dies back, so there is always something to water
    if (s.on && !reduced) s.lawn.forEach((g, i) => (s.lawn[i] = max(0.12, g - dt * 0.004)))
    const full = s.lawn.filter((g) => g > (s.told ? 0.7 : 0.88)).length >= n * 0.92
    if (full && !s.told) onBloom?.()
    s.told = full
    s.bow = reduced ? +full : clamp(s.bow + (full ? dt * 0.8 : -dt), 0, 1)

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    if (s.bow > 0) {
      const R = min(span * 0.44, 205)
      const u = s.bow * s.bow * (3 - 2 * s.bow)
      ctx.lineWidth = 9
      ctx.lineCap = 'butt'
      RAINBOW.forEach((c, i) => {
        ctx.strokeStyle = `rgba(${c},.5)`
        ctx.beginPath()
        ctx.arc((SIDE + right) / 2, TOP - 4, R - i * 8.5, PI, PI + PI * u)
        ctx.stroke()
      })
      ctx.lineCap = 'round'
    }
    // blades: three to a slot, a dark pass behind a light one
    const breeze = reduced ? 0 : t
    for (const back of [true, false]) {
      ctx.beginPath()
      for (let x = SIDE + 3; x < right - 2; x += 3.4) {
        const q = ((x - SIDE) / span) * n - 0.5
        const i = clamp(Math.floor(q), 0, n - 2)
        const g = s.lawn[i] + (s.lawn[i + 1] - s.lawn[i]) * clamp(q - i, 0, 1)
        const e = min(1, (min(x - SIDE, right - x) + 6) / 20)
        const jag = 0.6 + 0.4 * abs(sin(x * 12.9 + (back ? 3 : 0)))
        const up = (6 + g * (back ? 23 : 17)) * jag * e
        const tilt = sin(x * 7.1) * up * 0.35 + (s.on ? sin(breeze * 2 + x * 0.05) * g * 1.8 : 0)
        ctx.moveTo(x - 1.6, TOP + 1)
        ctx.quadraticCurveTo(x - 0.6 + tilt * 0.2, TOP - up * 0.6, x + tilt, TOP - up)
        ctx.quadraticCurveTo(x + 1 + tilt * 0.2, TOP - up * 0.5, x + 1.9, TOP + 1)
      }
      ctx.fillStyle = grass
      ctx.fill()
      if (back) {
        ctx.fillStyle = 'rgba(0,45,30,.42)'
        ctx.fill()
      }
    }
    ctx.fillStyle = grass
    ctx.fillRect(SIDE + 2, TOP - 2, span - 4, 3)
    s.lawn.forEach((g, i) => {
      const u = clamp((g - 0.5) / 0.5, 0, 1)
      const x = slot(i) + sin(i * 5) * 4
      if (u > 0 && abs(x - cx) > 17) bloom(ctx, x, u, (0.8 + 0.35 * abs(sin(i * 3.3))) * (s.on ? 1 + 0.02 * sin(breeze * 3 + i) : 1), flowerColors[i % (flowerColors.length || 1)] ?? FLOWERS[0], grass, i)
    })

    ctx.strokeStyle = ctx.fillStyle = water
    for (const bead of [false, true]) {
      ctx.globalAlpha = bead ? 0.75 : 0.9
      ctx.beginPath()
      for (const d of s.drops) {
        if (d.bead !== bead) continue
        if (bead) {
          ctx.moveTo(d.x + d.r, d.y)
          ctx.arc(d.x, d.y, d.r, 0, 7)
        } else {
          ctx.moveTo(d.x, d.y)
          ctx.lineTo(d.x - d.vx * 0.02, d.y - d.vy * 0.02)
        }
      }
      ctx.lineWidth = 2.2
      if (bead) ctx.fill()
      else ctx.stroke()
    }
    ctx.globalAlpha = 1
    sprinkler(ctx, cx, py, s.a, s.on)
    return !reduced && (s.on || turning || s.held || s.drops.length > 0 || (s.bow > 0 && s.bow < 1))
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : near(x, y) && 'grab'))

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function bloom(ctx: CanvasRenderingContext2D, x: number, u: number, tall: number, color: string, grass: string, i: number) {
  const up = (16 + 24 * u) * tall
  const lean = sin(i * 2.1) * 5
  const y = TOP - up
  ctx.strokeStyle = grass
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(x, TOP)
  ctx.quadraticCurveTo(x, TOP - up * 0.6, x + lean, y)
  ctx.stroke()
  const r = 8.2 * min(1, u * 1.3) ** 1.5
  ctx.fillStyle = color
  ctx.strokeStyle = 'rgba(60,10,50,.22)'
  ctx.lineWidth = 0.9
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2 + i
    ctx.beginPath()
    ctx.ellipse(x + lean + cos(a) * r * 0.66, y + sin(a) * r * 0.66, r * 0.62, r * 0.42, a, 0, 7)
    ctx.fill()
    ctx.stroke()
  }
  ctx.fillStyle = i % 5 === 1 ? '#8a4b1e' : '#ffd866'
  ctx.beginPath()
  ctx.arc(x + lean, y, r * 0.38, 0, 7)
  ctx.fill()
}

/** Tripod, brass body, and the arm that swings. */
function sprinkler(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, on: boolean) {
  ctx.strokeStyle = '#6d7688'
  ctx.lineWidth = 4
  ctx.beginPath()
  for (const k of [-15, 0, 15]) {
    ctx.moveTo(x, y + 8)
    ctx.lineTo(x + k, TOP - 1)
  }
  ctx.stroke()
  const metal = (from: string, to: string, half: number) => {
    const g = ctx.createLinearGradient(-half, 0, half, 0)
    g.addColorStop(0, from)
    g.addColorStop(0.35, '#fff3cf')
    g.addColorStop(1, to)
    return g
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = metal('#e0a63a', '#8a5a12', 8)
  ctx.beginPath()
  ctx.roundRect(-7, 0, 14, 17, 3)
  ctx.fill()
  ctx.rotate(a)
  ctx.fillStyle = metal('#d8453b', '#7d1512', 9)
  ctx.beginPath()
  ctx.roundRect(-9, -8, 18, 16, 6)
  ctx.fill()
  ctx.fillStyle = metal('#e0a63a', '#8a5a12', 5)
  ctx.beginPath()
  ctx.moveTo(-5.5, -7)
  ctx.lineTo(-3.6, -21)
  ctx.lineTo(3.6, -21)
  ctx.lineTo(5.5, -7)
  ctx.fill()
  ctx.fillStyle = on ? '#e6f6ff' : '#3a3f4c'
  ctx.beginPath()
  ctx.ellipse(0, -21, 3.4, 1.5, 0, 0, 7)
  ctx.fill()
  ctx.restore()
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
