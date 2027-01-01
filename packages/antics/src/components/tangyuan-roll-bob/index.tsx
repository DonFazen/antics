import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface TangyuanRollBobProps extends AnticProps {
  /** The card or bar the bowl stands on. */
  children?: ReactNode
  /** One lump of dough on the board for each colour. */
  doughColors?: string[]
  /** Colour of the bowl's pattern. Default `"#d8343c"`. */
  bowl?: string
  /** Colour of the syrup. Default `"#e8b45a"`. */
  syrup?: string
  /** Biggest ball radius in px. Default 20. */
  maxBall?: number
  /** How much rolling a full-size ball takes, in px of hand movement. Default 700. */
  rolling?: number
  /** Balls that make a full bowl. Default 7. */
  serving?: number
  /** Called when the bowl is full, just before it is eaten. */
  onServed?: () => void
  className?: string
  style?: CSSProperties
}

interface Ball {
  x: number; y: number; vx: number; vy: number
  z: number // depth inside the bowl, -1 back to 1 front
  vz: number
  r: number
  c: number // which dough
  round: number // 0 a torn pinch, 1 a perfect ball
  spin: number
  dip: number; dv: number
  soup: boolean
  gone: number // 0 to 1 while it is being eaten
}

const TOP = 184
const SIDE = 24
const BELOW = 50
const RX = 74 // rim of the bowl
const RY = 19
const HIGH = 66
const { sin, cos, abs, min, max, hypot, PI } = Math

/**
 * Pinch some rice dough off the board and move your hand about to roll it: it gets
 * rounder and bigger. Drop it in the bowl of hot syrup and it splashes and bobs with
 * the rest. A full bowl gets eaten, and you start again.
 */
export function TangyuanRollBob({
  children,
  doughColors = ['#fff8ee', '#ffb0c4', '#b9dc92'],
  bowl = '#d8343c',
  syrup = '#e8b45a',
  maxBall = 20,
  rolling = 700,
  serving = 7,
  onServed,
  className,
  style,
  ...schedule
}: TangyuanRollBobProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    balls: [] as Ball[],
    ball: null as Ball | null, // in the hand
    held: false,
    eat: 0,
    w: 0,
    dent: 0, // which lump was pinched, shrinking then growing back
    lump: -1,
    slosh: 0, sv: 0,
    bits: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; c: string; g: number }[],
  }).current
  const kinds = max(1, min(4, doughColors.length))
  const bowlX = () => s.w - SIDE - RX - 14
  const rim = TOP - HIGH
  const lumpX = (i: number) => SIDE + 34 + i * 42

  const findBall = (x: number, y: number) => {
    for (let i = s.balls.length - 1; i >= 0; i--) {
      const b = s.balls[i]
      if (!b.gone && hypot(x - b.x, y - b.y) < b.r + 6) return b
    }
  }
  const findLump = (x: number, y: number) => {
    for (let i = 0; i < kinds; i++) if (abs(x - lumpX(i)) < 23 && y > TOP - 50 && y < TOP + 4) return i
    return -1
  }
  const inSoup = (x: number, y: number) => ((x - bowlX()) / RX) ** 2 + ((y - rim) / (RY + 6)) ** 2 < 1
  const hit = (x: number, y: number) => !!findBall(x, y) || findLump(x, y) >= 0
  const grab = (x: number, y: number) => {
    let b = findBall(x, y)
    const i = findLump(x, y)
    if (!b && i >= 0) {
      b = { x, y, vx: 0, vy: 0, z: 0, vz: 0, r: 9, c: i, round: 0, spin: rand(0, 6), dip: 0, dv: 0, soup: false, gone: 0 }
      s.balls.push(b)
      s.lump = i
      s.dent = 1
      // too many lying about: the oldest one that is not in the bowl goes
      if (s.balls.length > 16) s.balls.splice(s.balls.findIndex((o) => !o.soup), 1)
      drops(x, TOP - 26, 8, '#fff', 60)
    }
    if (!b) return false
    if (b.soup) drops(b.x, b.y, 8, syrup, 130)
    b.soup = false
    s.ball = b
    s.held = true
    return true
  }
  const drops = (x: number, y: number, n: number, c: string, v: number, g = 900) => {
    for (let i = 0; i < n && s.bits.length < 110; i++) {
      const a = rand(-PI, 0)
      const k = rand(0.3, 1) * v
      s.bits.push({ x, y, vx: cos(a) * k, vy: sin(a) * k * 1.4, r: rand(1.4, 3.8), life: rand(0.5, 1.1), c, g })
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    if (s.w !== w) {
      for (const b of s.balls) if (b.soup) b.x += w - s.w // the bowl keeps to the right
      s.w = w
      if (!s.balls.length) {
        for (let i = 0; i < 2; i++) s.balls.push({ x: bowlX() + (i ? 26 : -22), y: rim, vx: 0, vy: 0, z: i ? 0.2 : -0.3, vz: 0, r: 15 + i * 2, c: i % kinds, round: 1, spin: i, dip: 0, dv: 0, soup: true, gone: 0 })
      }
    }
    const bx = bowlX()
    if (!pointer.down && s.held) {
      s.held = false
      const b = s.ball
      if (b) {
        b.vx = reduced ? 0 : clamp(pointer.vx * 0.5, -420, 420)
        b.vy = reduced ? 0 : clamp(pointer.vy * 0.5, -420, 420)
      }
      s.ball = null
    }

    let busy = s.held || s.dent > 0 || !!s.eat || !!s.bits.length
    const stir = pointer.inside && !s.held && inSoup(pointer.x, pointer.y) && hypot(pointer.vx, pointer.vy) > 5
    const surface = rim + 6
    for (const b of s.balls) {
      if (b === s.ball) {
        const ox = b.x
        const oy = b.y
        const k = reduced ? 1 : min(1, dt * 30)
        b.x += (clamp(pointer.x, b.r, w - b.r) - b.x) * k
        b.y += (clamp(pointer.y, b.r, TOP - b.r * 0.4) - b.y) * k
        const d = hypot(b.x - ox, b.y - oy)
        b.spin += (d / b.r) * (b.x < ox ? -1 : 1)
        b.round = min(1, b.round + (d / max(80, rolling)) * 1.5)
        b.r = min(max(9, maxBall), b.r + (d / max(80, rolling)) * (maxBall - 9))
        continue
      }
      if (b.soup) {
        // floating in the bowl: x and depth on the surface, plus a bob
        if (stir && hypot(pointer.x - b.x, (pointer.y - surface - b.z * RY) * 2.5) < b.r + 26) {
          b.vx += clamp(pointer.vx, -500, 500) * dt * 6
          b.vz += clamp(pointer.vy, -500, 500) * dt * 0.12
        }
        const room = RX - b.r - 6
        b.vx *= 1 - min(1, dt * 1.8)
        b.vz *= 1 - min(1, dt * 1.8)
        b.x += b.vx * dt
        b.z += b.vz * dt
        for (const o of s.balls) {
          if (o === b || !o.soup) continue
          const dx = o.x - b.x
          const dz = (o.z - b.z) * RX * 0.7
          const d = hypot(dx, dz) || 1
          const over = (b.r + o.r) * 0.82 - d
          if (over > 0) {
            b.x -= (dx / d) * over * 0.3
            b.z -= ((dz / d) * over * 0.3) / (RX * 0.7)
            if (over > 2 && !reduced && hypot(b.vx, b.dv) > 0.5) busy = true
          }
        }
        const q = hypot((b.x - bx) / room, b.z)
        if (q > 1) {
          b.x = bx + (b.x - bx) / q
          b.z /= q
          b.vx *= -0.5
          b.vz *= -0.5
        }
        b.dv += (-b.dip * 170 - b.dv * 3.4) * dt
        b.dip = clamp(b.dip + b.dv * dt, -16, 24)
        b.y = surface + b.z * (RY - 7) + b.dip - b.r * 0.3
        b.spin += (b.vx / b.r) * dt
        if (abs(b.vx) > 2 || abs(b.dv) > 2 || abs(b.dip) > 0.4) busy = true
      } else {
        const was = b.y
        if (reduced) b.y = TOP - b.r
        else {
          b.vy += 1500 * dt
          b.x += b.vx * dt
          b.y += b.vy * dt
        }
        b.spin += (b.vx / b.r) * dt
        if (abs(b.x - bx) < RX - b.r * 0.5 && was <= surface && (b.y > surface - 4 || reduced)) {
          b.soup = true
          b.z = rand(-0.4, 0.5)
          b.dip = 4
          b.dv = min(260, 60 + b.vy * 0.28)
          b.vx *= 0.3
          s.sv += 3
          if (!reduced) drops(b.x, surface, 16, syrup, 90 + b.vy * 0.28)
          for (const o of s.balls) if (o !== b && o.soup) [o.dv, o.vx] = [o.dv + rand(20, 60), o.vx + (o.x - b.x) * 1.6]
        } else if (abs(b.x - bx) < RX && b.y > rim + 8 && b.y < TOP) {
          // down the outside of the bowl
          const d = b.x < bx ? -1 : 1
          b.vx = d * max(60, abs(b.vx) * 0.6)
          b.x += d * 260 * dt
        } else if (b.y > TOP - b.r && b.x > SIDE && b.x < w - SIDE && was < TOP + 4) {
          b.y = TOP - b.r
          b.vy = b.vy > 90 ? b.vy * -0.3 : 0
          b.vx *= 1 - min(1, dt * 1.6)
          const wall = b.x < bx ? bx - RX * 0.62 - b.r : bx + RX * 0.62 + b.r
          if ((b.x < bx && b.x > wall) || (b.x > bx && b.x < wall)) [b.x, b.vx] = [wall, b.vx * -0.4]
        }
        if (abs(b.vx) > 3 || abs(b.vy) > 25 || (b.y < TOP - b.r - 1 && !reduced)) busy = true
      }
    }
    // a full bowl: petals, then down they go one by one
    const soup = s.balls.filter((b) => b.soup)
    if (!s.eat && soup.length >= max(1, serving) && !s.held) {
      s.eat = 0.001
      drops(bx, rim - 10, 34, '#ffd23f', 330, 420)
      s.sv += 5
      onServed?.()
    }
    if (s.eat) {
      s.eat += reduced ? 9 : dt
      soup.forEach((b, i) => {
        if (s.eat > 1.5 + i * 0.16) {
          if (!b.gone) b.dv = -330
          b.gone = min(1, b.gone + (reduced ? 1 : dt * 3.6))
          if (b.gone === 1) drops(b.x, b.y - 26, 6, doughColors[b.c] ?? '#fff', 120)
        }
      })
      if (!soup.some((b) => b.gone < 1)) s.eat = 0
    }
    s.balls = s.balls.filter((b) => b.gone < 1 && b.y < h + 40)
    s.dent = max(0, s.dent - (reduced ? 1 : dt * 1.6))
    s.sv += (-s.slosh * 160 - s.sv * 5) * dt
    s.slosh += s.sv * dt
    if (abs(s.sv) > 0.05) busy = true

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    board(ctx)
    // back of the bowl and the syrup
    ctx.save()
    ctx.translate(bx, rim)
    ctx.rotate(reduced ? 0 : s.slosh * 0.02)
    const oval = (rx: number, ry: number, y = 0) => {
      ctx.beginPath()
      ctx.ellipse(0, y, rx, ry, 0, 0, TAU)
    }
    oval(RX + 4, RY + 3)
    ctx.fillStyle = '#fffaf2'
    ctx.fill()
    oval(RX, RY)
    ctx.fillStyle = '#d9cfc2'
    ctx.fill()
    ctx.save()
    ctx.clip()
    oval(RX - 2, RY - 2, 6)
    ctx.fillStyle = syrup
    ctx.fill()
    const g = ctx.createLinearGradient(-RX, -8, RX, 20)
    g.addColorStop(0, 'rgba(255,255,255,.5)')
    g.addColorStop(0.4, 'rgba(255,255,255,.05)')
    g.addColorStop(1, 'rgba(90,40,0,.35)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
    ctx.restore()

    const order = s.balls.filter((b) => b.soup).sort((a, b) => a.z - b.z)
    for (const b of order) {
      ctx.save()
      // only what is above the surface shows clearly
      ctx.beginPath()
      ctx.rect(0, 0, w, surface + b.z * (RY - 7) + 5)
      ctx.ellipse(b.x, surface + b.z * (RY - 7) + 4, b.r, b.r * 0.34, 0, 0, TAU)
      if (b.gone) ctx.rect(0, 0, w, h)
      ctx.clip()
      ball(ctx, b)
      ctx.restore()
      if (b.gone) continue
      ctx.strokeStyle = 'rgba(255,255,255,.55)'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.ellipse(b.x, surface + b.z * (RY - 7) + 4, b.r * 0.98, b.r * 0.34, 0, 0.1, PI - 0.1)
      ctx.stroke()
    }
    front(ctx, bx, reduced ? 0 : s.slosh * 0.02)
    for (const b of s.balls) {
      if (b.soup) continue
      if (b.y > TOP - b.r - 2 && b !== s.ball && b.y < TOP) {
        ctx.fillStyle = 'rgba(0,0,0,.3)'
        ctx.beginPath()
        ctx.ellipse(b.x, TOP, b.r * 0.8, 3, 0, 0, TAU)
        ctx.fill()
      }
      ball(ctx, b)
    }
    for (const p of s.bits) {
      p.life -= dt
      p.vy += p.g * dt
      p.vx *= 1 - (p.g < 500 ? 1.4 : 0) * dt
      p.x += (p.vx + (p.g < 500 ? sin(t * 6 + p.r * 9) * 40 : 0)) * dt
      p.y += p.vy * dt
      ctx.globalAlpha = clamp(p.life * 3, 0, 1)
      ctx.fillStyle = p.c
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.bits = reduced ? [] : s.bits.filter((p) => p.life > 0)
    return !reduced && (busy || stir)
  }

  const ball = (ctx: CanvasRenderingContext2D, b: Ball) => {
    ctx.save()
    ctx.translate(b.x, b.y - (b.gone ? b.gone * 30 : 0))
    ctx.scale(1 - b.gone * 0.7, 1 - b.gone * 0.7)
    const path = () => {
      ctx.beginPath()
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * TAU
        const k = b.r * (1 + (1 - b.round) * (sin(a * 3 + b.spin) * 0.2 + sin(a * 5 + b.c - b.spin) * 0.1))
        ctx.lineTo(cos(a) * k, sin(a) * k)
      }
      ctx.closePath()
    }
    path()
    ctx.fillStyle = doughColors[b.c % kinds] ?? '#fff8ee'
    ctx.fill()
    const g = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r * 1.1)
    g.addColorStop(0, 'rgba(255,255,255,.85)')
    g.addColorStop(0.45, 'rgba(255,255,255,.1)')
    g.addColorStop(1, 'rgba(120,50,40,.42)')
    ctx.fillStyle = g
    ctx.fill()
    // creases roll round and smooth out
    if (b.round < 1) {
      ctx.strokeStyle = `rgba(120,60,40,${0.35 * (1 - b.round)})`
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(cos(b.spin) * 4, sin(b.spin) * 4, b.r * 0.5, b.spin, b.spin + 1.8)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255,255,255,.9)'
    ctx.beginPath()
    ctx.ellipse(-b.r * 0.36, -b.r * 0.44, b.r * 0.2, b.r * 0.13, -0.6, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  /** Wooden board with a soft lump of each dough. */
  const board = (ctx: CanvasRenderingContext2D) => {
    const L = kinds * 42 + 26
    ctx.fillStyle = '#b9824a'
    ctx.beginPath()
    ctx.roundRect(SIDE + 2, TOP - 9, L, 9, 4)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,235,200,.45)'
    ctx.fillRect(SIDE + 6, TOP - 8, L - 8, 2)
    for (let i = 0; i < kinds; i++) {
      const k = s.lump === i ? 1 - 0.35 * sin(s.dent * PI) * s.dent : 1
      ctx.save()
      ctx.translate(lumpX(i), TOP - 8)
      ctx.scale(1 + (1 - k) * 0.3, k)
      ctx.beginPath()
      ctx.moveTo(-20, 0)
      ctx.bezierCurveTo(-25, -20, -14, -34, 1, -31)
      ctx.bezierCurveTo(15, -35, 25, -18, 20, 0)
      ctx.closePath()
      ctx.fillStyle = doughColors[i] ?? '#fff8ee'
      ctx.fill()
      const g = ctx.createRadialGradient(-7, -23, 2, 0, -12, 30)
      g.addColorStop(0, 'rgba(255,255,255,.8)')
      g.addColorStop(0.5, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(120,50,40,.45)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = 'rgba(120,60,40,.25)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(4, -14, 8, -2.2, -0.4)
      ctx.stroke()
      ctx.restore()
    }
  }

  const front = (ctx: CanvasRenderingContext2D, bx: number, tilt: number) => {
    ctx.save()
    ctx.translate(bx, rim)
    ctx.rotate(tilt)
    const wall = () => {
      ctx.beginPath()
      ctx.moveTo(-RX - 4, 0)
      ctx.ellipse(0, 0, RX + 4, RY + 3, 0, PI, 0, true)
      ctx.bezierCurveTo(RX, 34, RX * 0.62, HIGH - 9, RX * 0.42, HIGH - 8)
      ctx.lineTo(RX * 0.42, HIGH)
      ctx.lineTo(-RX * 0.42, HIGH)
      ctx.lineTo(-RX * 0.42, HIGH - 8)
      ctx.bezierCurveTo(-RX * 0.62, HIGH - 9, -RX, 34, -RX - 4, 0)
    }
    wall()
    ctx.fillStyle = '#fffaf2'
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = bowl
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(0, 7, RX + 4, RY + 3, 0, 0, PI)
    ctx.stroke()
    ctx.lineWidth = 2
    for (let i = -3; i <= 3; i++) {
      const x = RX * 0.94 * sin(i * 0.42)
      const y = 38 - abs(i) * 4.4
      ctx.beginPath()
      ctx.arc(x, y, 7, PI * 0.2, PI * 2)
      ctx.arc(x - 1, y + 1, 3, 0, PI * 1.5)
      ctx.stroke()
    }
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-RX, HIGH - 3)
    ctx.lineTo(RX, HIGH - 3)
    ctx.stroke()
    const g = ctx.createLinearGradient(-RX, 0, RX, 0)
    g.addColorStop(0, 'rgba(70,40,60,.35)')
    g.addColorStop(0.3, 'rgba(255,255,255,.4)')
    g.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(70,40,60,.5)')
    ctx.fillStyle = g
    ctx.fillRect(-RX - 5, 0, RX * 2 + 10, HIGH)
    ctx.restore()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(0, 0, RX + 3, RY + 2, 0, 0.05, PI - 0.05)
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
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
