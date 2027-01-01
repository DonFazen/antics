import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface LionDanceLettuceProps extends AnticProps {
  /** The card the lion hides behind. */
  children?: ReactNode
  /** Colour of the lion. Default `"#e5262b"`. */
  color?: string
  /** Colour of the trim, horn and scroll rods. Default `"#ffc531"`. */
  trim?: string
  /** Lettuce colour. Default `"#7ccf3f"`. */
  greens?: string
  /** Width of the lion's head in px. Default 104. */
  size?: number
  /** Leaves thrown about per lettuce. Default 26. */
  leaves?: number
  /** What the scroll says after a meal. Default `"Good luck!"`. */
  message?: string
  /** Called each time a lettuce is eaten. */
  onEat?: () => void
  className?: string
  style?: CSSProperties
}

const TOP = 178 // canvas reach above the card
const SIDE = 20
const BELOW = 24
const ROPE = 58
const { sin, cos, abs, min, max, hypot, PI } = Math

/**
 * A dancing lion peeks over the card. Take the lettuce off its line and dangle
 * it: the lion trots after it, leaps, shreds it and unrolls a lucky scroll.
 */
export function LionDanceLettuce({
  children,
  color = '#e5262b',
  trim = '#ffc531',
  greens = '#7ccf3f',
  size = 104,
  leaves = 26,
  message = 'Good luck!',
  onEat,
  className,
  style,
  ...schedule
}: LionDanceLettuceProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: 0, y: 0, vx: 0, vy: 0, // head
    lx: 0, ly: 0, lvx: 0, lvy: 0, // lettuce
    held: false,
    grown: 1, // a new lettuce grows from 0 to 1
    jaw: 0,
    chew: 0, // seconds since the bite, 0 = hungry
    leap: 0,
    tilt: 0,
    blink: 0,
    pet: 0,
    w: 0,
    bits: [] as { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; life: number; red: boolean }[],
  }).current
  const R = size / 2

  const hit = (x: number, y: number) => (!s.chew && hypot(x - s.lx, y - s.ly) < 32) || hypot(x - s.x, y - s.y) < R * 0.9
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    if (!s.chew && hypot(x - s.lx, y - s.ly) < 32) s.held = true
    else s.pet = 1
    return true
  }

  const bite = () => {
    s.chew = 0.001
    s.held = false
    s.grown = 0
    for (let i = 0; i < min(60, leaves); i++) {
      const a = rand(-PI - 0.4, 0.4)
      const v = rand(90, 430)
      s.bits.push({ x: s.lx, y: s.ly, vx: cos(a) * v, vy: sin(a) * v * 0.6, a: rand(0, TAU), va: rand(-7, 7), r: rand(6, 13), life: rand(1.6, 3), red: i % 5 === 4 })
    }
    s.bits.splice(0, s.bits.length - 120)
    onEat?.()
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const tipX = w - SIDE - 26
    const homeX = max(SIDE + R, w * 0.36)
    const homeY = TOP - R * 0.42
    if (s.w !== w) {
      s.w = w
      s.x = homeX
      s.y = homeY
      s.lx = tipX - 22
      s.ly = 16 + ROPE
    }
    if (!pointer.down) s.held = false
    const px = clamp(pointer.x, 20, w - 20)
    const py = clamp(pointer.y, 24, h - 20)

    // lettuce: a weight on an elastic line, or in the hand
    if (s.held) {
      if (reduced) [s.lx, s.ly] = [px, py]
      s.lvx = (px - s.lx) * 22
      s.lvy = (py - s.ly) * 22
    } else if (reduced) [s.lx, s.ly] = [tipX - 22, 16 + ROPE]
    else {
      const dx = tipX - s.lx
      const dy = 14 - s.ly
      const d = hypot(dx, dy) || 1
      const pull = max(0, d - ROPE) * 70
      s.lvx += (dx / d) * pull * dt
      s.lvy += ((dy / d) * pull + 900) * dt
      const drag = Math.exp(-dt * (hypot(s.lvx, s.lvy) < 60 ? 5 : 3))
      s.lvx *= drag
      s.lvy *= drag
    }
    if (!reduced) {
      s.lx += s.lvx * dt
      s.ly += s.lvy * dt
    }

    // lion: trots along behind the card, then goes for it
    const hungry = !s.chew && s.grown > 0.9
    const near = abs(s.lx - s.x) < R * 1.1 && s.ly < TOP + 30
    if (hungry && s.held && near) s.leap += dt
    else if (!s.held) s.leap = 0
    const jump = hungry && s.held && (s.leap > 0.16 || (reduced && near))
    let tx = homeX
    let ty = homeY
    if (hungry && s.held) {
      tx = clamp(s.lx, SIDE + R, w - SIDE - R)
      ty = homeY - abs(sin(t * 9)) * 9
    }
    if (jump) {
      tx = s.lx
      ty = s.ly - R * 0.38
    }
    if (s.chew) {
      tx = clamp(s.x, SIDE + R * 1.1, w - SIDE - R * 1.1)
      ty = TOP - R * 1.05 - 34 + (s.chew < 1.1 ? abs(sin(s.chew * 14)) * -5 : 0)
      if (s.chew > 3.4) ty = homeY
    }
    if (reduced) {
      s.x = tx
      s.y = ty
    } else {
      const k = jump ? 190 : 60
      s.vx += ((tx - s.x) * k - s.vx * (jump ? 19 : 12)) * dt
      s.vy += ((ty - s.y) * k - s.vy * (jump ? 19 : 11)) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
    }
    if (jump && (hypot(s.lx - s.x, s.ly - s.y - R * 0.38) < R * 0.42 || s.leap > 1)) bite()
    if (s.chew) {
      s.chew += reduced ? 0 : dt
      if (s.chew > 4 || (reduced && !pointer.down)) s.chew = 0
    } else if (s.grown < 1) s.grown = reduced ? 1 : min(1, s.grown + dt * 1.8)
    s.pet = max(0, s.pet - (reduced ? 1 : dt * 1.1))
    const open = jump ? 1 : s.pet ? 0.7 : s.chew ? (s.chew < 1.1 ? 0.5 + sin(s.chew * 28) * 0.5 : s.chew < 3.5 ? 0.45 : 0.1) : s.held ? 0.55 : 0.16
    s.jaw = reduced ? open : lerp(s.jaw, open, min(1, dt * 22))
    s.tilt = reduced ? 0 : lerp(s.tilt, clamp(s.vx * 0.0016, -0.4, 0.4) + (s.pet ? sin(t * 22) * 0.1 * s.pet : 0), min(1, dt * 12))
    s.blink = s.pet || (s.chew > 0 && s.chew < 1.2) ? 1 : 0

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const px2 = tipX + clamp((s.lx - tipX) * 0.06, -10, 10)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, TOP)
    ctx.clip()
    // bamboo rod
    for (const [lw, c] of [[6, '#8a6a2c'], [3, '#d9b45c']] as const) {
      ctx.lineWidth = lw
      ctx.strokeStyle = c
      ctx.beginPath()
      ctx.moveTo(w - SIDE - 12, TOP + 10)
      ctx.quadraticCurveTo(w - SIDE + 4, 60, px2, 14)
      ctx.stroke()
    }
    lion(ctx, pointer.inside && !s.held ? pointer.x : s.lx, pointer.inside && !s.held ? pointer.y : s.ly, t, reduced)
    ctx.restore()
    if (!s.chew) {
      ctx.strokeStyle = '#f4d9b0'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(px2, 14)
      const slack = max(0, ROPE - hypot(s.lx - px2, s.ly - 14))
      ctx.quadraticCurveTo((px2 + s.lx) / 2, (s.ly + 14) / 2 + slack, s.lx, s.ly - 18 * s.grown)
      ctx.stroke()
      lettuce(ctx)
    }
    for (const b of s.bits) {
      b.life -= dt
      b.vx *= 1 - 2.4 * dt
      b.vy = min(b.vy + 420 * dt, 85 + sin(t * 5 + b.r) * 40)
      b.x += (b.vx + cos(t * 4 + b.a) * 26) * dt
      b.y += b.vy * dt
      b.a += b.va * dt
      ctx.save()
      ctx.globalAlpha = clamp(b.life * 2, 0, 1) * clamp(min(h - b.y, b.y) / 24, 0, 1)
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.scale(1, 0.45 + 0.5 * abs(sin(b.a * 1.7)))
      if (b.red) {
        ctx.fillStyle = color
        ctx.fillRect(-b.r * 0.4, -b.r * 0.3, b.r * 0.9, b.r * 0.6)
      } else leaf(ctx, b.r)
      ctx.restore()
    }
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)

    return (
      !reduced &&
      (s.held || !!s.chew || s.grown < 1 || !!s.pet || !!s.bits.length || abs(s.vx) + abs(s.vy) + abs(s.lvx) + abs(s.lvy) > 5 || abs(s.jaw - open) > 0.01 || abs(s.x - tx) + abs(s.y - ty) > 0.5)
    )
  }

  const leaf = (ctx: CanvasRenderingContext2D, r: number) => {
    ctx.beginPath()
    ctx.moveTo(-r, 0)
    ctx.bezierCurveTo(-r * 0.6, -r * 1.1, r * 0.6, -r, r, -r * 0.1)
    ctx.bezierCurveTo(r * 0.7, r, -r * 0.5, r * 0.9, -r, 0)
    ctx.fillStyle = greens
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,220,.28)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,230,.75)'
    ctx.lineWidth = r * 0.16
    ctx.beginPath()
    ctx.moveTo(-r * 0.9, 0)
    ctx.lineTo(r * 0.6, -r * 0.05)
    ctx.stroke()
  }

  const lettuce = (ctx: CanvasRenderingContext2D) => {
    ctx.save()
    ctx.translate(s.lx, s.ly)
    ctx.rotate(clamp(s.lvx * 0.0016, -0.7, 0.7))
    ctx.scale(s.grown, s.grown)
    // frilly leaves fanned from a pale stem, dark at the back
    for (let ring = 0; ring < 3; ring++) {
      for (let i = 0; i < 7 - ring * 2; i++) {
        const n = 6 - ring * 2
        const a = (i / max(1, n) - 0.5) * (2.7 - ring * 0.5)
        ctx.save()
        ctx.translate(0, -14)
        ctx.rotate(a)
        const L = 40 - ring * 5
        ctx.beginPath()
        ctx.moveTo(-3, 0)
        for (let k = 0; k <= 10; k++) {
          const u = (k / 10) * PI
          const f = L * (k % 2 ? 1 : 0.88)
          ctx.lineTo(-cos(u) * 13, L * 0.62 + sin(u) * f * 0.42)
        }
        ctx.lineTo(3, 0)
        ctx.fillStyle = greens
        ctx.fill()
        const g = ctx.createLinearGradient(0, 0, 0, L)
        g.addColorStop(0, 'rgba(255,255,225,.9)')
        g.addColorStop(0.55, `rgba(255,255,170,${0.12 + ring * 0.14})`)
        g.addColorStop(1, `rgba(0,60,10,${0.4 - ring * 0.17})`)
        ctx.fillStyle = g
        ctx.fill()
        ctx.strokeStyle = 'rgba(0,70,20,.25)'
        ctx.lineWidth = 0.8
        ctx.stroke()
        ctx.restore()
      }
    }
    // red ribbon round the stem
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(-8, -18, 16, 8, 3)
    ctx.ellipse(-9, -20, 7, 4, 0.5, 0, TAU)
    ctx.ellipse(9, -20, 7, 4, -0.5, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  const lion = (ctx: CanvasRenderingContext2D, lookX: number, lookY: number, t: number, reduced: boolean) => {
    const el = (x: number, y: number, rx: number, ry = rx, a = 0) => {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, a, 0, TAU)
      ctx.fill()
    }
    /** A scalloped, fluffy blob. */
    const fur = (x: number, y: number, rx: number, ry: number, n: number, from = 0, to = TAU) => {
      ctx.fillStyle = '#fff6e6'
      for (let i = 0; i <= n; i++) {
        const a = from + ((to - from) * i) / n
        el(x + cos(a) * rx, y + sin(a) * ry, 0.13)
      }
    }
    // the cloth body, hanging down behind the card
    ctx.save()
    ctx.translate(s.x, s.y)
    const drop = max(0, TOP - s.y) / R + 0.2
    ctx.scale(R, R)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-0.62, 0)
    ctx.quadraticCurveTo(-0.95, drop * 0.6, -0.8, drop)
    ctx.lineTo(0.8, drop)
    ctx.quadraticCurveTo(0.95, drop * 0.6, 0.62, 0)
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.22)'
    ctx.fill()
    for (let y = 0.75; y < drop; y += 0.38) {
      ctx.fillStyle = trim
      ctx.fillRect(-0.86, y + 0.1, 1.72, 0.09)
      ctx.fillStyle = '#fff6e6'
      for (let x = -0.8; x < 0.85; x += 0.16) el(x, y + 0.22, 0.08)
    }

    ctx.rotate(s.tilt)
    // ears
    const flap = reduced ? 0 : sin(t * 20) * 0.16 * (s.held || s.pet || s.chew ? 1 : 0)
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.translate(d * 0.74, -0.42)
      ctx.rotate(d * (0.55 + flap))
      ctx.fillStyle = '#fff6e6'
      el(d * 0.12, -0.04, 0.32, 0.23)
      ctx.fillStyle = color
      el(d * 0.12, -0.04, 0.24, 0.15)
      ctx.restore()
    }
    const jaw = s.jaw * 0.52
    // inside of the mouth, then the lower jaw with its beard
    ctx.fillStyle = '#4a0710'
    ctx.beginPath()
    ctx.roundRect(-0.6, 0.2, 1.2, 0.3 + jaw, 0.2)
    ctx.fill()
    ctx.fillStyle = '#ff7f92'
    el(0, 0.45 + jaw * 0.9, 0.3, 0.15)
    ctx.save()
    ctx.translate(0, jaw)
    fur(0, 0.42, 0.62, 0.2, 9, 0, PI)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-0.64, 0.4)
    ctx.quadraticCurveTo(0, 0.6, 0.64, 0.4)
    ctx.quadraticCurveTo(0.5, 0.8, 0, 0.8)
    ctx.quadraticCurveTo(-0.5, 0.8, -0.64, 0.4)
    ctx.fill()
    ctx.fillStyle = trim
    for (let i = -2; i < 3; i++) el(i * 0.2, 0.67 - abs(i) * 0.04, 0.045)
    ctx.restore()
    // lucky scroll, unrolling from the mouth
    if (s.chew > 1.1 || (reduced && s.chew)) {
      const u = reduced ? 1 : clamp((s.chew - 1.1) * 3, 0, 1) * clamp((3.7 - s.chew) * 4, 0, 1)
      ctx.save()
      ctx.scale(1 / R, 1 / R)
      ctx.rotate(-s.tilt)
      ctx.font = '800 17px Georgia,serif'
      const sw = max(70, ctx.measureText(message).width + 26)
      const y = R * (0.42 + jaw * 0.6)
      ctx.fillStyle = '#d3141d'
      ctx.fillRect(-sw / 2, y, sw, 34 * u)
      ctx.fillStyle = '#ffe9a8'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (u > 0.6) ctx.fillText(message, 0, y + 18, w0() - 40)
      ctx.fillStyle = trim
      for (const k of [0, 34 * u]) {
        ctx.beginPath()
        ctx.roundRect(-sw / 2 - 7, y + k - 3.5, sw + 14, 7, 3.5)
        ctx.fill()
      }
      ctx.restore()
    }
    // skull
    fur(0, -0.05, 0.92, 0.42, 16, -0.2, PI + 0.2)
    const dome = () => {
      ctx.beginPath()
      ctx.moveTo(-0.92, 0.12)
      ctx.bezierCurveTo(-1, -0.7, -0.55, -0.98, 0, -0.98)
      ctx.bezierCurveTo(0.55, -0.98, 1, -0.7, 0.92, 0.12)
      ctx.bezierCurveTo(0.6, 0.42, -0.6, 0.42, -0.92, 0.12)
      ctx.fill()
    }
    ctx.fillStyle = color
    dome()
    const g = ctx.createRadialGradient(-0.3, -0.65, 0.05, 0, -0.2, 1.15)
    g.addColorStop(0, 'rgba(255,255,255,.4)')
    g.addColorStop(0.45, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(60,0,20,.5)')
    ctx.fillStyle = g
    dome()
    // horn, forehead mirror and swirls
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.moveTo(-0.13, -0.93)
    ctx.quadraticCurveTo(-0.02, -1.12, 0.1, -1.34)
    ctx.quadraticCurveTo(0.17, -1.08, 0.14, -0.93)
    ctx.fill()
    el(0, -0.72, 0.17)
    ctx.fillStyle = '#e8f6ff'
    el(0, -0.72, 0.11)
    ctx.fillStyle = '#9cc3dd'
    el(0.03, -0.69, 0.07)
    ctx.strokeStyle = trim
    ctx.lineWidth = 0.055
    for (const d of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(d * 0.42, -0.78, 0.09, 0, 4.4)
      ctx.moveTo(d * 0.86, -0.1)
      ctx.arc(d * 0.78, -0.1, 0.08, 0, 4.4)
      ctx.stroke()
    }
    // eyes
    const lx = lookX - s.x
    const ly = lookY - s.y
    const ld = hypot(lx, ly) || 1
    const reach = min(1, ld / 60) * 0.075
    for (const d of [-1, 1]) {
      const x = d * 0.4
      ctx.fillStyle = trim
      el(x, -0.3, 0.295, 0.285)
      ctx.fillStyle = '#fff'
      el(x, -0.3, 0.235)
      if (s.blink) {
        ctx.fillStyle = color
        el(x, -0.3, 0.24)
        ctx.strokeStyle = '#2a0710'
        ctx.lineWidth = 0.06
        ctx.beginPath()
        ctx.arc(x, -0.24, 0.14, PI + 0.3, -0.3)
        ctx.stroke()
      } else {
        ctx.fillStyle = '#16121c'
        el(x + (lx / ld) * reach, -0.3 + (ly / ld) * reach, 0.145)
        ctx.fillStyle = '#fff'
        el(x + (lx / ld) * reach + 0.05, -0.35 + (ly / ld) * reach, 0.05)
      }
      fur(x, -0.5, 0.24, 0.07, 5, PI, TAU)
      ctx.fillStyle = trim
      el(d * 0.86, 0.12, 0.13)
    }
    // muzzle and teeth
    ctx.fillStyle = '#fff'
    for (let i = -3; i < 3; i++) {
      ctx.beginPath()
      ctx.roundRect(i * 0.15 + 0.01, 0.22, 0.13, 0.16, 0.03)
      ctx.fill()
    }
    fur(0, 0.2, 0.6, 0.1, 10, 0.1, PI - 0.1)
    ctx.fillStyle = trim
    el(0, 0.06, 0.24, 0.15)
    ctx.fillStyle = color
    el(0, 0.02, 0.15, 0.1)
    ctx.fillStyle = 'rgba(255,255,255,.6)'
    el(-0.05, -0.02, 0.045, 0.028)
    ctx.restore()
  }
  const w0 = () => s.w || 300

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
