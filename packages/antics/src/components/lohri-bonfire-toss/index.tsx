import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface LohriBonfireTossProps extends AnticProps {
  /** The card or footer the fire burns on. */
  children: ReactNode
  /** Flame colours from the hot middle outwards. */
  flameColors?: [string, string, string]
  /** Height of the calm fire in px. A well-fed one is about twice as tall. Default 80. */
  flame?: number
  /** Where the fire stands along the top edge, 0 to 1. Default 0.36. */
  position?: number
  /** How strongly the fire lights the element, 0 to 1. Default 0.45. */
  glow?: number
  /** Colour of the plate. Default `"#c98a2e"`. */
  plateColor?: string
  /** Called when something lands in the fire. */
  onToss?: (count: number) => void
  className?: string
  style?: CSSProperties
}

const TOP = 230
const SIDE = 50
const FLAMES: [string, string, string] = ['#fff0a8', '#ff9d1f', '#ff3b12']
const MAX_FLAMES = 120
const MAX_SPARKS = 170

type Snack = 'corn' | 'nut' | 'rewri'
interface Bit {
  kind: Snack
  x: number
  y: number
  vx: number
  vy: number
  a: number
  /** Offset inside the hand. */
  ox: number
  oy: number
  rest: number
  /** Already popped: it will not burn again. */
  done: boolean
}

/**
 * A small bonfire on top of a card, with a plate of popcorn, peanuts and
 * rewri beside it. Grab a handful and throw it in: it crackles into sparks,
 * the corn pops back out, and the flames leap higher with every handful.
 */
export function LohriBonfireToss({
  children,
  flameColors = FLAMES,
  flame = 80,
  position = 0.36,
  glow = 0.45,
  plateColor = '#c98a2e',
  onToss,
  className,
  style,
  ...schedule
}: LohriBonfireTossProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement>(null)
  const s = useRef({
    heat: 1,
    awake: 6,
    mx: 0,
    owed: 0,
    fed: 0,
    flames: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number }[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
    bits: [] as Bit[],
    held: false,
    moved: 0,
    px: 0,
    py: 0,
    sprites: new Map<string, HTMLCanvasElement>(),
  }).current

  const blob = (c: string) => {
    let k = s.sprites.get(c)
    if (k) return k
    if (s.sprites.size > 12) s.sprites.clear()
    k = document.createElement('canvas')
    k.width = k.height = 64
    const g = k.getContext('2d')!
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    f.addColorStop(0, '#000')
    f.addColorStop(0.35, 'rgba(0,0,0,.65)')
    f.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = f
    g.fillRect(0, 0, 64, 64)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = c
    g.fillRect(0, 0, 64, 64)
    s.sprites.set(c, k)
    return k
  }

  /** One piece of food, drawn around 0, 0. */
  const snack = (ctx: CanvasRenderingContext2D, kind: Snack, x: number, y: number, a: number, z = 1) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(z, z)
    if (kind === 'corn') {
      for (let i = 0; i < 5; i++) {
        const q = (i / 5) * TAU
        ctx.fillStyle = i % 2 ? '#fff9e6' : '#ffedb5'
        ctx.beginPath()
        ctx.arc(Math.cos(q) * 3.5, Math.sin(q) * 3.2, 3.5, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = '#e8a93a'
      ctx.beginPath()
      ctx.arc(0.6, 0.8, 1.7, 0, TAU)
      ctx.fill()
    } else if (kind === 'nut') {
      ctx.fillStyle = '#c98b4e'
      ctx.beginPath()
      ctx.arc(-3.6, 0, 4, 0, TAU)
      ctx.arc(3.8, 0, 4.6, 0, TAU)
      ctx.rect(-3, -2.8, 6, 5.6)
      ctx.fill()
      ctx.strokeStyle = 'rgba(90,45,10,.55)'
      ctx.lineWidth = 0.9
      ctx.beginPath()
      for (const i of [-5, -2.5, 2.5, 5]) {
        ctx.moveTo(i, -2.6)
        ctx.lineTo(i + 0.6, 2.6)
      }
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,235,200,.45)'
      ctx.fillRect(-4.5, -2.9, 8, 1)
    } else {
      ctx.fillStyle = '#e6b765'
      ctx.beginPath()
      ctx.ellipse(0, 0, 5.4, 4.6, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#fff6de'
      for (let i = 0; i < 9; i++) ctx.fillRect(Math.cos(i * 2.4) * i * 0.45 - 0.8, Math.sin(i * 2.4) * i * 0.4 - 0.5, 1.7, 1)
    }
    ctx.restore()
  }

  const spark = (x: number, y: number, n: number, v: number) => {
    while (n-- > 0 && s.sparks.length < MAX_SPARKS) {
      const a = rand(-Math.PI, 0)
      const u = rand(0.3, 1) * v
      s.sparks.push({ x, y, vx: Math.cos(a) * u, vy: Math.sin(a) * u - 60, life: rand(0.4, 1.3), c: pick(flameColors.slice(0, 2)) })
    }
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced, readColor }: Frame) => {
    const bw = w - SIDE * 2
    if (bw < 120) return false // not laid out yet
    const fx = SIDE + clamp(bw * position, 46, bw - 120)
    const bx = w - SIDE - 56
    ctx.clearRect(0, 0, w, h)
    if (pointer.x !== s.mx) s.awake = 8
    s.mx = pointer.x
    s.awake -= dt
    if (!reduced) s.heat += (1 - s.heat) * Math.min(1, dt * 0.22)
    const tall = flame * s.heat

    /* firelight on the element below */
    ctx.save()
    ctx.beginPath()
    const inner = host.current?.firstElementChild
    ctx.roundRect(SIDE, TOP, bw, h - TOP, (inner && parseFloat(getComputedStyle(inner).borderTopLeftRadius)) || 0)
    ctx.clip()
    const R = 150 + 170 * s.heat
    const light = (alpha: number, r: number) => {
      ctx.globalAlpha = clamp(glow * alpha * (reduced ? 1 : 0.94 + Math.sin(t * 13) * 0.04 + Math.sin(t * 29) * 0.03), 0, 1)
      ctx.drawImage(blob(readColor(flameColors[1])), fx - r, TOP - r * 0.7, r * 2, r * 1.4)
    }
    light(0.55 + s.heat * 0.3, R)
    ctx.restore()
    ctx.globalAlpha = 0.24
    const halo = Math.min(tall * 1.4, fx, 150) // stays inside the canvas
    ctx.drawImage(blob(readColor(flameColors[1])), fx - halo, TOP - halo * 1.15, halo * 2, halo * 1.8)
    ctx.globalAlpha = 1

    /* food in the hand, in the air, or on the ledge */
    if (s.held) {
      s.moved += Math.hypot(pointer.x - s.px, pointer.y - s.py)
      s.px = pointer.x
      s.py = pointer.y
      if (!pointer.down) {
        s.held = false
        let vx = clamp(pointer.vx, -1100, 1100)
        let vy = clamp(pointer.vy, -900, 900)
        // tapped only: toss it for them
        if (s.moved < 6) [vx, vy] = toss(s.px, s.py, fx)
        for (const b of s.bits) {
          if (b.rest !== -1) continue
          b.rest = 0
          b.vx = vx * rand(0.94, 1.06)
          b.vy = vy * rand(0.94, 1.06)
        }
        if (reduced) s.bits = []
        if (reduced) s.heat = Math.min(2.1, s.heat + 0.3)
      }
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      if (b.rest === -1) {
        b.x = s.px + b.ox
        b.y = s.py + b.oy
        continue
      }
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 10))
      b.vy += 1100 * dt
      for (let k = 0; k < n; k++) {
        b.x += (b.vx * dt) / n
        b.y += (b.vy * dt) / n
        if (!b.done && Math.abs(b.x - fx) < 30 && b.y > TOP - Math.min(70, tall * 0.55) && b.y < TOP) {
          // into the fire
          s.heat = Math.min(2.2, s.heat + 0.14)
          spark(b.x, TOP - 26, 20, 420)
          s.fed++
          onToss?.(s.fed)
          s.bits.splice(i, 1)
          if (b.kind === 'corn') {
            for (let j = 0; j < 3 && s.bits.length < 40; j++) {
              s.bits.push({ kind: 'corn', x: b.x, y: TOP - 34, vx: rand(-210, 210), vy: rand(-620, -330), a: rand(0, TAU), ox: 0, oy: 0, rest: 0, done: true })
            }
          }
          break
        }
      }
      if (b.x < 10 || b.x > w - 10) {
        b.x = clamp(b.x, 10, w - 10)
        b.vx *= -0.5
      }
      if (b.y > TOP - 5 && b.y < TOP + 16 && b.x > SIDE - 3 && b.x < w - SIDE + 3 && b.vy > 0) {
        b.y = TOP - 5
        b.vy = b.vy > 120 ? b.vy * -0.38 : 0
        b.vx *= 0.72
        b.rest += dt
      }
      if (b.vy === 0) b.rest += dt
      b.a += b.vx * dt * 0.06
    }
    s.bits = s.bits.filter((b) => b.rest < 5 && b.y < h + 10)

    /* logs */
    const log = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.lineCap = 'round'
      for (const [lw, c, o] of [[13, '#3a2116', 0], [10, '#7a4a2b', -1], [3, '#a86f45', -3.4]] as const) {
        ctx.strokeStyle = c
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.moveTo(x0, y0 + o)
        ctx.lineTo(x1, y1 + o)
        ctx.stroke()
      }
      ctx.fillStyle = '#d9a873'
      ctx.beginPath()
      ctx.ellipse(x0, y0, 3.4, 5.4, 0, 0, TAU)
      ctx.fill()
    }
    log(fx - 40, TOP - 7, fx + 20, TOP - 13)
    log(fx + 40, TOP - 7, fx - 18, TOP - 15)

    /* flames */
    if (!reduced) {
      s.owed += dt * 125
      for (; s.owed > 1; s.owed--) {
        if (s.flames.length >= MAX_FLAMES) continue
        const o = (Math.random() + Math.random() - 1) * 25 * Math.sqrt(s.heat)
        const life = rand(0.45, 0.95)
        s.flames.push({ x: fx + o, y: TOP - 12, vx: -o * 0.9, vy: (-tall * rand(0.95, 1.35)) / life / 1.15, r: rand(13, 21) * Math.sqrt(s.heat), life, max: life })
      }
      if (s.awake > 0 && Math.random() < dt * 9 * s.heat) spark(fx + rand(-16, 16), TOP - 20, 1, 190)
    } else if (!s.flames.length || s.fed < 0) {
      for (let i = 0; i < 60; i++) {
        const u = (i % 12) / 12
        s.flames.push({ x: fx + Math.sin(i * 7) * 24 * (1 - u), y: -u, vx: 0, vy: 0, r: 18, life: 1 - u, max: 1 })
      }
    }
    ctx.globalCompositeOperation = 'lighter'
    for (let i = s.flames.length - 1; i >= 0; i--) {
      const f = s.flames[i]
      if (!reduced) {
        f.life -= dt
        if (f.life <= 0) {
          s.flames.splice(i, 1)
          continue
        }
        f.x += (f.vx + Math.sin(t * 9 + f.y * 0.05) * 22) * dt
        f.y += f.vy * dt
      }
      const k = f.life / f.max
      const r = f.r * (0.35 + k * 0.85)
      const y = reduced ? TOP - 12 + f.y * tall : f.y
      ctx.globalAlpha = Math.min(1, k * 1.5) * 0.4
      ctx.drawImage(blob(readColor(flameColors[k > 0.72 ? 0 : k > 0.36 ? 1 : 2])), f.x - r, y - r * 1.35, r * 2, r * 2.7)
    }
    ctx.lineWidth = 2
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i]
      p.life -= dt
      p.vy += 260 * dt
      p.vx *= 1 - dt * 1.2
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.life <= 0 || p.y > TOP + 40) {
        s.sparks.splice(i, 1)
        continue
      }
      ctx.globalAlpha = Math.min(1, p.life * 2.5)
      ctx.strokeStyle = p.c
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    // a log in front of the flames
    log(fx - 27, TOP - 5, fx + 30, TOP - 5)

    /* plate of food */
    const kinds: Snack[] = ['corn', 'nut', 'rewri']
    for (let i = 0; i < 27; i++) {
      const row = i < 11 ? 0 : i < 19 ? 1 : i < 25 ? 2 : 3
      const m = [11, 8, 6, 2][row]
      const q = i - [0, 11, 19, 25][row] - (m - 1) / 2
      snack(ctx, kinds[(i * 5 + row) % 3], bx + q * 8.2, TOP - 15 - row * 7.5 - Math.cos(q * 0.3) * 2, i * 1.7)
    }
    ctx.fillStyle = plateColor
    ctx.beginPath()
    ctx.moveTo(bx - 54, TOP - 14)
    ctx.quadraticCurveTo(bx - 44, TOP, bx - 26, TOP)
    ctx.lineTo(bx + 26, TOP)
    ctx.quadraticCurveTo(bx + 44, TOP, bx + 54, TOP - 14)
    ctx.quadraticCurveTo(bx, TOP - 8, bx - 54, TOP - 14)
    ctx.fill()
    const g = ctx.createLinearGradient(bx - 54, 0, bx + 54, 0)
    g.addColorStop(0, 'rgba(0,0,0,.3)')
    g.addColorStop(0.35, 'rgba(255,255,255,.55)')
    g.addColorStop(0.6, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,0,.4)')
    ctx.fillStyle = g
    ctx.fill()

    for (const b of s.bits) snack(ctx, b.kind, b.x, b.y, b.a, Math.min(1.25, (5 - b.rest) * 2))
    return !reduced && (s.held || s.awake > 0 || s.sparks.length > 0 || s.bits.length > 0 || s.heat > 1.04)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(
    () => () => {
      s.held = false
      s.bits = []
      s.sparks = []
      s.flames = []
    },
    [enabled],
  )

  /** Speed that carries something from x, y into the fire. */
  const toss = (x: number, y: number, fx: number): [number, number] => [(fx - x) / 0.62, (TOP - 40 - y) / 0.62 - 341]
  const take = (x: number, y: number) => {
    s.px = x
    s.py = y
    s.moved = 0
    for (let i = 0; i < 5 && s.bits.length < 40; i++) {
      s.bits.push({ kind: (['corn', 'nut', 'rewri', 'corn', 'nut'] as const)[i], x, y, vx: 0, vy: 0, a: rand(0, TAU), ox: Math.cos(i * 1.3) * 9, oy: Math.sin(i * 1.3) * 8, rest: -1, done: false })
    }
  }

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          type="button"
          aria-label="Throw a handful into the fire"
          onPointerDown={(e) => {
            if (e.button || s.held) return
            const c = ref.current!.getBoundingClientRect()
            s.held = true
            take(e.clientX - c.left, e.clientY - c.top)
          }}
          onClick={(e) => {
            if (e.detail) return // pointer presses are handled above
            const w = ref.current!.clientWidth
            const bw = w - SIDE * 2
            take(w - SIDE - 56, TOP - 40)
            const [vx, vy] = toss(s.px, s.py, SIDE + clamp(bw * position, 46, bw - 120))
            for (const b of s.bits) if (b.rest === -1) Object.assign(b, { rest: 0, x: s.px + b.ox, y: s.py + b.oy, vx: vx * rand(0.96, 1.04), vy })
            wake()
          }}
          style={{ position: 'absolute', top: -48, right: 2, width: 108, height: 50, padding: 0, border: 0, background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
        />
      )}
    </AnticHost>
  )
}
