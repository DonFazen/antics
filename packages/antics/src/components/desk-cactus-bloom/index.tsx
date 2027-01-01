import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface DeskCactusBloomProps extends AnticProps {
  /** The card the cactus stands on. */
  children: ReactNode
  /** Height of the cactus with its pot in px. Default 150. */
  size?: number
  /** Where it stands, 0 left to 1 right. Default 0.3. */
  at?: number
  /** Cactus colour. Default `"#4fae6a"`. */
  color?: string
  /** Flower colours, used in turn. */
  flowerColors?: string[]
  /** Pot colour. Default `"#d9774a"`. */
  potColor?: string
  /** Watering can colour. Default `"#6d8fe0"`. */
  canColor?: string
  /** Seconds a full cactus takes to dry out. Default 40. */
  dry?: number
  /** Called when it is given too much and bursts. */
  onBurst?: () => void
  className?: string
  style?: CSSProperties
}

interface Bit { x: number; y: number; vx: number; vy: number; r: number; age: number; c: string; petal: boolean }

const { abs, cos, exp, hypot, max, min, sin, PI } = Math
const TOP = 230
const SIDE = 30
const WATER = '#8fd4ff'
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A potted cactus with a watering can beside it. Hold the can over the cactus
 * and it drinks: it swells up and flowers pop open one after the other. Keep
 * pouring and it gets rounder and rounder, until it bursts into a fountain.
 */
export function DeskCactusBloom({
  children,
  size = 150,
  at = 0.3,
  color = '#4fae6a',
  flowerColors = ['#ff6fa5', '#ffb43d', '#ff8a5c'],
  potColor = '#d9774a',
  canColor = '#6d8fe0',
  dry = 40,
  onBurst,
  className,
  style,
  ...schedule
}: DeskCactusBloomProps) {
  const enabled = useEnabled(schedule)
  const S = size
  const s = useRef({
    w: 0,
    x: 0, // the plant
    water: 0.3, // 1 is as much as it can take
    shown: 0.3,
    fat: 0,
    vfat: 0,
    lean: 0,
    vlean: 0,
    blooms: [1, 0, 0, 0, 0],
    spray: 0,
    can: { x: -1, y: 0, vy: 0, a: 0 },
    held: false,
    gx: 0,
    gy: 0,
    pour: 0,
    prick: 0,
    was: false,
    bits: [] as Bit[],
    quiet: 0,
    cursor: '',
  }).current
  const hitCan = (x: number, y: number) => abs(x - s.can.x) < S * 0.32 && y > TOP + s.can.y - S * 0.42 && y < TOP + s.can.y + 4
  const hitPlant = (x: number, y: number) => abs(x - s.x) < S * 0.22 && y > TOP - S * 0.95 && y < TOP - S * 0.25

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const lo = SIDE + S * 0.3
    const hi = w - SIDE - S * 0.3
    s.x = lerp(lo, hi, clamp(at, 0, 1))
    const can = s.can
    if (can.x < 0 || (s.w !== w && !s.held)) can.x = clamp(s.x + S * 0.85 * (at > 0.6 ? -1 : 1), lo, hi)
    s.w = w
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const overCan = hitCan(px, py)
    const overPlant = !overCan && hitPlant(px, py)
    if (pressed && overCan) {
      s.held = true
      s.gx = px - can.x
      s.gy = py - can.y
    } else if (pressed && overPlant) {
      // ouch
      s.prick = 1
      s.vlean += (px < s.x ? 1 : -1) * 5
      s.vfat -= 3
    }
    s.prick = max(0, s.prick - dt * 1.1)

    /* the can */
    const aim = () => (can.x < s.x ? 1 : -1)
    let side = aim() // which way the spout points
    let raining = false
    if (s.held) {
      can.x = clamp(px - s.gx, S * 0.34, w - S * 0.34)
      can.y = clamp(py - s.gy, S * 0.44 - TOP, 0)
      can.vy = 0
      side = aim()
      const spout = can.x + side * S * 0.42
      const above = TOP + can.y - S * 0.1 < TOP - S * 0.62
      raining = above && abs(spout - s.x) < S * 0.42
      if (!pointer.down) {
        s.held = false
        // never set down inside the pot
        if (abs(can.x - s.x) < S * 0.62) can.x = clamp(s.x + (can.x < s.x && s.x - S * 0.7 > lo ? -0.7 : 0.7) * S, lo, hi)
      }
    } else if (can.y < 0 || can.vy) {
      can.vy += 1500 * dt
      can.y += can.vy * dt
      if (can.y >= 0 || reduced) {
        can.y = 0
        can.vy = can.vy > 200 && !reduced ? -can.vy * 0.25 : 0
      }
    }
    can.a = reduced ? +raining * 0.6 : lerp(can.a, raining ? 0.62 : 0, min(1, dt * 12))
    const pouring = raining && can.a > 0.4 && s.spray <= 0
    if (pouring) {
      s.water += dt * 0.27
      s.pour += dt * 60
      const mx = can.x + side * S * (0.4 * cos(can.a) - 0.02)
      const my = TOP + can.y - S * 0.14 + S * 0.24 * sin(can.a)
      while (s.pour >= 1 && !reduced) {
        s.pour--
        if (s.bits.length < 170) s.bits.push({ x: mx + rand(-5, 5), y: my + rand(-4, 4), vx: side * rand(10, 46), vy: rand(20, 60), r: rand(1.3, 2.6), age: 0, c: WATER, petal: false })
      }
    } else if (s.water > 0.3 && s.spray <= 0) s.water = max(0.3, s.water - dt / max(2, dry))

    /* flowers open at set levels, and drop when it dries out */
    let changing = false
    s.blooms.forEach((b, i) => {
      const open = s.water > 0.36 + i * 0.12 || i === 0
      if (open && s.spray <= 0 && b < 1) {
        if (!b) {
          s.vfat += 3.4
          s.vlean += rand(-2, 2)
        }
        s.blooms[i] = reduced ? 1 : min(1, b + dt * 2.6)
        changing = true
      } else if (!open && b > 0 && s.water < 0.32) {
        s.blooms[i] = max(0, b - dt * 0.6)
        changing = true
      }
    })
    if (s.water >= 1.12 && s.spray <= 0) {
      /* too much */
      s.spray = reduced ? 0.01 : 1.7
      onBurst?.()
      s.blooms.forEach((b, i) => {
        const c = flowerColors[i % flowerColors.length] ?? '#ff6fa5'
        if (b && !reduced) for (let k = 0; k < 9; k++) s.bits.push({ x: s.x, y: TOP - S * 0.75, vx: rand(-280, 280), vy: -rand(120, 460), r: S * 0.032, age: rand(0, 0.4), c, petal: true })
        s.blooms[i] = 0
      })
    }
    if (s.spray > 0) {
      s.spray -= dt
      s.water = max(0.3, s.water - dt * 0.55)
      s.vlean += sin(t * 31) * 90 * dt
      for (let k = 0; k < 5 && s.bits.length < 230 && !reduced; k++) {
        const a = rand(-2.9, -0.25)
        s.bits.push({ x: s.x + cos(a) * S * 0.14, y: TOP - S * 0.55 + sin(a) * S * 0.24, vx: cos(a) * rand(160, 360), vy: sin(a) * rand(240, 430), r: rand(1.4, 3), age: 0, c: WATER, petal: false })
      }
      if (s.spray <= 0) s.water = 0.3
    }

    /* the plant is a spring: it swells, wobbles and leans */
    s.shown = reduced ? s.water : lerp(s.shown, s.water, min(1, dt * 5))
    const near = pointer.inside && hypot(px - s.x, py - TOP + S * 0.5) < S * 0.8
    if (near && !s.held) s.vlean += clamp(pointer.vx, -800, 800) * 0.012 * dt
    s.vlean += (-s.lean * 130 - s.vlean * 5) * dt
    s.vfat += (-s.fat * 190 - s.vfat * 7) * dt
    if (reduced) s.lean = s.fat = 0
    else {
      s.lean = clamp(s.lean + s.vlean * dt, -0.4, 0.4)
      s.fat = clamp(s.fat + s.vfat * dt, -0.3, 0.3)
    }
    const full = clamp((s.shown - 0.3) / 0.8, 0, 1.05)
    const tense = full > 0.8 && s.spray <= 0 ? (full - 0.8) * 5 : 0
    s.quiet = near || overCan || s.held ? 0 : s.quiet + dt

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.save()
    ctx.translate(s.x + sin(t * 60) * tense * 1.6, TOP)
    ctx.scale(S, S)
    const dark = mix(color, '#06281c', 42)
    const light = mix(color, '#f3ffb4', 32)
    /* pot */
    const pot = ctx.createLinearGradient(-0.2, 0, 0.2, 0)
    pot.addColorStop(0, mix(potColor, '#000', 22))
    pot.addColorStop(0.35, mix(potColor, '#fff', 22))
    pot.addColorStop(1, mix(potColor, '#2a0a10', 40))
    ctx.fillStyle = '#3a2618'
    ell(ctx, 0, -0.255, 0.17, 0.035)
    ctx.save()
    ctx.translate(0, -0.25)
    ctx.rotate(s.lean)
    /* body and arms: rounder the more it has drunk */
    const plump = 1 + full * 0.62 + s.fat
    const tall = 0.5 * (1 + full * 0.08 - s.fat * 0.5)
    const wide = 0.125 * plump
    const limb = (x: number, y: number, rx: number, ry: number, rot: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      const g = ctx.createLinearGradient(-rx, 0, rx, 0)
      g.addColorStop(0, dark)
      g.addColorStop(0.36, light)
      g.addColorStop(0.6, color)
      g.addColorStop(1, dark)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.roundRect(-rx, -ry, rx * 2, ry * 2, rx)
      ctx.fill()
      ctx.strokeStyle = mix(color, '#06281c', 26)
      ctx.lineWidth = 0.009
      ctx.beginPath()
      for (const k of [-0.55, 0, 0.55]) {
        ctx.moveTo(k * rx, ry * 0.86)
        ctx.quadraticCurveTo(k * rx * 1.25, 0, k * rx * 0.8, -ry * 0.88)
      }
      ctx.stroke()
      ctx.strokeStyle = '#fdf6d8'
      ctx.lineWidth = 0.008
      ctx.beginPath()
      const out = 0.028 + s.prick * 0.035 + tense * 0.02
      for (let i = 0; i < 5; i++) {
        const q = lerp(ry * 0.72, -ry * 0.72, i / 4)
        for (const k of [-1, 1]) {
          ctx.moveTo(k * rx * 0.97, q)
          ctx.lineTo(k * (rx + out), q - 0.014)
          ctx.moveTo(k * rx * 0.3, q - 0.03)
          ctx.lineTo(k * (rx * 0.3 + 0.014), q - 0.048)
        }
      }
      ctx.stroke()
      ctx.restore()
    }
    const ax = wide + 0.075 * plump
    limb(-ax, -tall * 0.62, 0.05 * plump, 0.12, -0.12 - full * 0.2)
    limb(-ax * 0.72, -tall * 0.42, 0.042 * plump, 0.085, 1.4)
    limb(ax, -tall * 0.72, 0.046 * plump, 0.1, 0.12 + full * 0.2)
    limb(ax * 0.72, -tall * 0.55, 0.04 * plump, 0.08, -1.4)
    limb(0, -tall / 2, wide, tall / 2 + 0.03, 0)
    /* face */
    const ey = -tall * 0.56
    const e = 0.012 / max(60, hypot(px - s.x, py - TOP + S * 0.5))
    const drinking = pouring && full < 0.8
    const shut = (t * 0.22) % 1 > 0.965 || drinking
    const wince = s.prick > 0.3 || tense > 0 || s.spray > 0
    ctx.lineWidth = 0.014
    for (const k of [-1, 1]) {
      const x = k * (0.05 + full * 0.012)
      ctx.strokeStyle = '#143222'
      ctx.fillStyle = 'rgba(255,110,120,.5)'
      ell(ctx, x * 1.55, ey + 0.036, 0.018 + tense * 0.006, 0.012)
      if (wince || shut) {
        ctx.beginPath()
        if (wince) {
          ctx.moveTo(x + k * 0.018, ey - 0.016)
          ctx.lineTo(x - k * 0.012, ey)
          ctx.lineTo(x + k * 0.018, ey + 0.014)
        } else ctx.arc(x, ey + 0.008, 0.017, PI + 0.2, TAU - 0.2)
        ctx.stroke()
      } else {
        ctx.fillStyle = '#143222'
        ell(ctx, x + (px - s.x) * e, ey + (py - TOP + S * 0.5) * e, 0.018, 0.022)
        ctx.fillStyle = '#fff'
        ell(ctx, x + (px - s.x) * e + 0.006, ey + (py - TOP + S * 0.5) * e - 0.008, 0.006, 0.006)
      }
    }
    ctx.beginPath()
    if (wince || drinking) ctx.ellipse(0, ey + 0.042, 0.013 + tense * 0.008, 0.013, 0, 0, TAU)
    else ctx.arc(0, ey + 0.02, 0.022, 0.4, PI - 0.4)
    ctx.stroke()
    /* flowers */
    const spots = [[0.02, -tall - 0.03], [-ax - 0.02, -tall * 0.62 - 0.12], [ax + 0.025, -tall * 0.72 - 0.1], [-wide * 0.8, -tall * 0.93], [wide * 0.85, -tall * 0.9]]
    s.blooms.forEach((b, i) => {
      if (b <= 0) return
      const r = 0.042 * (b < 1 ? b * (1 + sin(b * PI) * 0.6) : 1) * (i ? 0.88 : 1.12)
      const c = flowerColors[i % flowerColors.length] ?? '#ff6fa5'
      ctx.save()
      ctx.translate(spots[i][0], spots[i][1])
      ctx.rotate(i + (1 - b) * 3)
      for (const [n, q, col] of [[8, 1, mix(c, '#5a0030', 18)], [6, 0.72, c]] as const) {
        ctx.fillStyle = col
        for (let k = 0; k < n; k++) {
          ctx.rotate(TAU / n)
          ell(ctx, r * q, 0, r * q * 0.8, r * 0.38)
        }
      }
      ctx.fillStyle = '#ffe58a'
      ell(ctx, 0, 0, r * 0.36, r * 0.36)
      ctx.restore()
    })
    ctx.restore()
    ctx.fillStyle = pot
    ctx.beginPath()
    ctx.moveTo(-0.17, -0.22)
    ctx.lineTo(0.17, -0.22)
    ctx.lineTo(0.125, 0)
    ctx.lineTo(-0.125, 0)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(-0.195, -0.27, 0.39, 0.07, 0.015)
    ctx.fill()
    ctx.fillStyle = 'rgba(40,8,8,.25)'
    ctx.fillRect(-0.165, -0.2, 0.33, 0.016)
    ctx.restore()

    /* watering can, spout to the right and mirrored when needed */
    ctx.save()
    ctx.translate(can.x, TOP + can.y - S * 0.14)
    ctx.scale(side * S, S)
    ctx.rotate(can.a)
    const tin = ctx.createLinearGradient(-0.16, 0, 0.16, 0)
    tin.addColorStop(0, mix(canColor, '#000', 32))
    tin.addColorStop(0.35, mix(canColor, '#fff', 35))
    tin.addColorStop(0.6, canColor)
    tin.addColorStop(1, mix(canColor, '#000', 28))
    ctx.strokeStyle = mix(canColor, '#000', 18)
    ctx.lineWidth = 0.032
    ctx.beginPath()
    ctx.moveTo(-0.14, 0.08)
    ctx.bezierCurveTo(-0.34, 0.06, -0.3, -0.2, -0.12, -0.13)
    ctx.moveTo(-0.11, -0.13)
    ctx.bezierCurveTo(-0.06, -0.31, 0.1, -0.31, 0.12, -0.13)
    ctx.stroke()
    ctx.lineWidth = 0.05
    ctx.beginPath()
    ctx.moveTo(0.12, 0.07)
    ctx.quadraticCurveTo(0.26, 0.04, 0.34, -0.13)
    ctx.stroke()
    ctx.fillStyle = mix(canColor, '#fff', 20)
    ctx.beginPath()
    ctx.moveTo(0.315, -0.15)
    ctx.lineTo(0.365, -0.115)
    ctx.lineTo(0.455, -0.16)
    ctx.lineTo(0.365, -0.235)
    ctx.fill()
    ctx.fillStyle = tin
    ctx.beginPath()
    ctx.moveTo(-0.13, -0.13)
    ctx.lineTo(0.13, -0.13)
    ctx.lineTo(0.16, 0.14)
    ctx.lineTo(-0.16, 0.14)
    ctx.fill()
    ctx.fillStyle = mix(canColor, '#000', 45)
    ell(ctx, 0, -0.13, 0.13, 0.025)
    ctx.fillStyle = 'rgba(0,0,0,.16)'
    ctx.fillRect(-0.15, 0.07, 0.3, 0.018)
    ctx.restore()

    s.bits = s.bits.filter((b) => {
      b.age += dt
      if (b.petal) {
        b.vx *= exp(-1.8 * dt)
        b.vy = min(b.vy + 700 * dt, 80)
      } else b.vy += 900 * dt
      b.x += (b.vx + (b.petal ? sin(b.age * 5 + b.r * 9) * 30 : 0)) * dt
      b.y += b.vy * dt
      ctx.globalAlpha = b.petal ? clamp((2.6 - b.age) * 2, 0, 1) : 0.85
      ctx.fillStyle = b.c
      ell(ctx, b.x, b.y, b.petal ? b.r * 1.4 : b.r * 0.8, b.petal ? b.r * 0.8 : b.r * 1.3)
      // water soaks into the plant, petals settle on the edge
      if (!b.petal) return b.y < TOP && !(b.vy > 0 && s.spray <= 0 && abs(b.x - s.x) < wide * S && b.y > TOP - S * (0.25 + tall * 0.95))
      if (b.y > TOP - 3) b.y = TOP - 3
      return b.age < 2.6
    })
    ctx.globalAlpha = 1

    const want = s.held ? 'grabbing' : overCan ? 'grab' : overPlant ? 'pointer' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (s.quiet > 8 && s.water <= 0.3 && !changing && !s.bits.length && !can.y && abs(s.lean) < 0.002)) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = p.clientX - r.left
      const y = p.clientY - r.top
      if (hitCan(x, y) || hitPlant(x, y)) e.preventDefault()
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
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fill()
}
