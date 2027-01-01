import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface DragonDancePearlProps extends AnticProps {
  /** The card the dragon weaves through. */
  children?: ReactNode
  /** Colour of the dragon. Default `"#e3342b"`. */
  color?: string
  /** Colour of the fins, horns and poles. Default `"#ffc933"`. */
  trim?: string
  /** Glow of the pearl. Default `"#7ff0ff"`. */
  pearl?: string
  /** Body sections. Default 28. */
  segments?: number
  /** Thickness of the body in px. Default 26. */
  size?: number
  /** Top speed in px per second. Default 520. */
  speed?: number
  /** Show the dancers' poles. Default true. */
  poles?: boolean
  /** Called when the dragon catches a tossed pearl. */
  onCatch?: () => void
  className?: string
  style?: CSSProperties
}

const B = 74 // canvas reach around the card
const STEP = 3 // px between remembered points of the head's path
const { sin, cos, abs, min, max, hypot, atan2, sign, ceil, PI } = Math

/**
 * A dragon on poles chases the pearl your cursor carries, threading behind and
 * in front of the card. Click to toss the pearl and it leaps up and swallows it.
 */
export function DragonDancePearl({
  children,
  color = '#e3342b',
  trim = '#ffc933',
  pearl = '#7ff0ff',
  segments = 28,
  size = 26,
  speed = 520,
  poles = true,
  onCatch,
  className,
  style,
  ...schedule
}: DragonDancePearlProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    path: [] as { x: number; y: number; front: boolean }[],
    x: 0, y: 0, a: 0, v: 0, // head
    front: true,
    was: false, // head was over the card
    flip: 1, // which way up the head is drawn
    px: 0, py: 0, pvx: 0, pvy: 0, // pearl
    tossed: 0, // seconds in the air
    gulp: -1, // how far down the body the pearl has got, in sections
    show: 1, // pearl size
    calm: 9, // seconds since the pearl last moved
    down: false,
    jaw: 0,
    w: 0,
    h: 0,
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const gap = size * 0.44
    const need = ceil(((segments + 1) * gap) / STEP) + 4
    if (s.w !== w || s.h !== h || reduced) {
      s.w = w
      s.h = h
      s.path = []
      s.x = w - B - 40
      s.y = B - 2
      s.a = -0.35
      s.v = 0
      s.px = s.x + 54
      s.py = s.y - 20
      s.front = true
    }
    // keep enough path for the whole body, laid out as a wave over the top edge
    for (let i = s.path.length; i < need; i++) {
      const d = (i * STEP) / 27
      const x = s.x - i * STEP * 0.86
      s.path.push({ x: x < 14 ? 28 - x : x, y: s.y + sin(d) * -24 + (x < 14 ? 40 : 0), front: ((d + PI / 2) / TAU) % 2 < 1 })
    }
    s.path.length = need

    // ---- pearl: in the cursor's hand, in the air, or being swallowed
    const press = pointer.down && !s.down && pointer.inside
    s.down = pointer.down
    if (press && !s.tossed && s.gulp < 0) {
      s.tossed = 0.001
      s.pvx = clamp(pointer.vx * 0.3, -260, 260)
      s.pvy = -430
      for (let i = 0; i < 10; i++) spark(s.px, s.py, 130, pearl)
    }
    if (s.tossed && !reduced) {
      s.tossed += dt
      s.pvy += 760 * dt
      s.px = clamp(s.px + s.pvx * dt, 18, w - 18)
      s.py = clamp(s.py + s.pvy * dt, 34, h - 18)
      if (s.py > h - 19) s.pvy *= -0.6
    } else if (pointer.inside && !reduced) {
      const k = min(1, dt * 26)
      const mx = clamp(pointer.x, 14, w - 14) - s.px
      const my = clamp(pointer.y, 14, h - 14) - s.py
      s.px += mx * k
      s.py += my * k
      if (hypot(mx, my) > 1) s.calm = 0
    }
    s.calm += dt
    s.show = s.gulp >= 0 ? 0 : min(1, s.show + dt * 4)

    // ---- head
    const dx = s.px - s.x
    const dy = s.py - s.y
    const d = hypot(dx, dy) || 1
    if (!reduced) {
      const near = d < size * 2.1 && !s.tossed
      let aim = atan2(dy, dx) + sin(t * 7) * 0.3
      if (near) aim = atan2(dy, dx) + 1.25 // close enough: coil round it
      const turn = atan2(sin(aim - s.a), cos(aim - s.a))
      const rest = s.gulp < 0 && !s.tossed && s.calm > (near ? 1.6 : 6)
      const want = rest ? 0 : s.tossed ? speed * 1.5 : s.gulp >= 0 ? speed * 0.35 : near ? speed * 0.42 : clamp(d * 3.4, speed * 0.4, speed)
      s.v += (want - s.v) * min(1, dt * 7)
      if (rest && s.v < 6) s.v = 0
      if (s.v) s.a += clamp(turn * (s.tossed ? 16 : 7), -11, 11) * dt * min(1, s.v / 160)
      s.x = clamp(s.x + cos(s.a) * s.v * dt, 24, w - 24)
      s.y = clamp(s.y + sin(s.a) * s.v * dt, 26, h - 20)
      if (s.tossed > 0.22 && (d < size * 0.9 || s.tossed > 1.6)) {
        s.tossed = 0
        s.gulp = 0
        s.x = s.px
        s.y = s.py
        for (let i = 0; i < 26; i++) spark(s.x, s.y, 300, i % 2 ? trim : pearl)
        onCatch?.()
      }
      // over the card, then out again: next time it takes the other side
      const e = max(B - s.x, s.x - w + B, B - s.y, s.y - h + B)
      if (e < -4) s.was = true
      else if (s.was && e > size * 0.8) {
        s.was = false
        s.front = !s.front
      }
      let q = s.path[0]
      for (let k = 0; k < 40; k++) {
        const m = hypot(s.x - q.x, s.y - q.y)
        if (m < STEP) break
        q = { x: q.x + ((s.x - q.x) / m) * STEP, y: q.y + ((s.y - q.y) / m) * STEP, front: s.front }
        s.path.unshift(q)
        s.path.pop()
      }
      if (s.gulp >= 0) {
        s.gulp += dt * 26
        if (s.gulp > segments) {
          const p = s.path[need - 1]
          for (let i = 0; i < 34; i++) spark(p.x, p.y, 330, [trim, pearl, color][i % 3])
          s.gulp = -1
          s.show = 0
          s.calm = 0
        }
      }
    }
    if (abs(cos(s.a)) > 0.25) s.flip = sign(cos(s.a))
    s.jaw += ((s.tossed ? 1 : s.gulp >= 0 ? 0 : clamp(1.3 - d / 130, 0.15, 0.7)) - s.jaw) * min(1, dt * 14)

    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const all = reduced && pointer.down
    for (const front of [false, true]) {
      ctx.save()
      if (!front) {
        ctx.beginPath()
        ctx.rect(0, 0, w, h)
        ctx.roundRect(B, B, w - B * 2, h - B * 2, 12)
        ctx.clip('evenodd')
      }
      for (let i = segments; i > 0; i--) {
        const at = (i * gap) / STEP
        const p = s.path[at | 0]
        if (p.front !== front) continue
        const o = s.path[max(0, (at | 0) - 3)]
        section(ctx, p, atan2(o.y - p.y, o.x - p.x), i, all || (s.gulp >= 0 && abs(s.gulp - i) < 2.2), t)
      }
      if (s.path[0].front === front) head(ctx, t, reduced)
      ctx.restore()
    }

    if (s.show > 0 && !all) {
      const r = 9 * s.show * (1 + 0.06 * sin(t * 9))
      const g = ctx.createRadialGradient(s.px, s.py, 0, s.px, s.py, r * 3.6)
      g.addColorStop(0, pearl)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.globalAlpha = 0.55
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(s.px, s.py, r * 3.6, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = pearl
      ctx.beginPath()
      ctx.arc(s.px, s.py, r, 0, TAU)
      ctx.fill()
      const k = ctx.createRadialGradient(s.px - r * 0.35, s.py - r * 0.4, 0, s.px, s.py, r)
      k.addColorStop(0, '#fff')
      k.addColorStop(0.5, 'rgba(255,255,255,.45)')
      k.addColorStop(1, 'rgba(60,20,120,.25)')
      ctx.fillStyle = k
      ctx.fill()
    }
    for (const p of s.sparks) {
      p.life -= dt
      p.vx *= 1 - 2 * dt
      p.vy += 260 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = clamp(p.life * 2, 0, 1)
      ctx.strokeStyle = p.c
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    s.sparks = reduced ? [] : s.sparks.filter((p) => p.life > 0)
    return !reduced && (s.v > 0 || !!s.tossed || s.gulp >= 0 || s.show < 1 || !!s.sparks.length || s.calm < 1.6)
  }

  const spark = (x: number, y: number, v: number, c: string) => {
    const a = rand(0, TAU)
    const k = rand(0.2, 1) * v
    if (s.sparks.length < 100) s.sparks.push({ x, y, vx: cos(a) * k, vy: sin(a) * k - 40, life: rand(0.35, 0.95), c })
  }

  const section = (ctx: CanvasRenderingContext2D, p: { x: number; y: number }, a: number, i: number, lit: boolean, t: number) => {
    const u = i / segments
    const r = (size / 2) * (i < 4 ? 0.82 + i * 0.05 : 1 - 0.72 * u ** 2.2) * (lit ? 1.25 : 1)
    if (poles && i % 5 === 3 && i < segments - 2) {
      ctx.strokeStyle = '#7a4a1e'
      ctx.lineWidth = 3.4
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x + sin(t * 5 + i) * 1.5, p.y + size * 1.55)
      ctx.stroke()
      ctx.strokeStyle = trim
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    // side frill
    ctx.fillStyle = trim
    ctx.beginPath()
    for (const d of [-1, 1]) {
      ctx.moveTo(r * 0.5, d * r * 0.75)
      ctx.lineTo(-r * 0.75, d * r * 1.42)
      ctx.lineTo(-r * 0.5, d * r * 0.7)
    }
    if (i === segments) {
      // tail plume
      ctx.moveTo(r, -r)
      ctx.quadraticCurveTo(-size * 0.6, -size * 0.6, -size * 1.3, -size * 0.35)
      ctx.quadraticCurveTo(-size * 0.7, 0, -size * 1.5, size * 0.05)
      ctx.quadraticCurveTo(-size * 0.7, size * 0.2, -size * 1.2, size * 0.5)
      ctx.quadraticCurveTo(-size * 0.5, size * 0.6, r, r)
    }
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 0.95, r, 0, 0, TAU)
    ctx.fill()
    const g = ctx.createLinearGradient(0, -r, 0, r)
    g.addColorStop(0, 'rgba(50,0,20,.5)')
    g.addColorStop(0.5, 'rgba(255,255,255,.22)')
    g.addColorStop(1, 'rgba(50,0,20,.5)')
    ctx.fillStyle = g
    ctx.fill()
    if (lit) {
      ctx.fillStyle = pearl
      ctx.globalAlpha *= 0.75
      ctx.fill()
      ctx.globalAlpha = 1
    }
    // scales and the ridge down the back
    ctx.strokeStyle = trim
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.arc(-r * 0.55, -r * 0.45, r * 0.42, -1.2, 1.2)
    ctx.moveTo(-r * 0.4, r * 0.06)
    ctx.arc(-r * 0.55, r * 0.45, r * 0.42, -1.2, 1.2)
    ctx.stroke()
    ctx.fillStyle = '#fff4cf'
    ctx.beginPath()
    ctx.moveTo(r * 0.5, 0)
    ctx.lineTo(-r * 0.7, -r * 0.24)
    ctx.lineTo(-r * 0.7, r * 0.24)
    ctx.fill()
    ctx.restore()
  }

  const head = (ctx: CanvasRenderingContext2D, t: number, reduced: boolean) => {
    const k = size / 26
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(s.a)
    ctx.scale(k * 1.15, k * 1.15 * s.flip)
    const flow = reduced ? 0 : sin(t * 9) * 3
    // mane
    for (const [c, m] of [[trim, 1], ['#fff4cf', 0.7]] as const) {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.moveTo(2, -12 * m)
      for (let i = 0; i < 6; i++) {
        const a = -2.3 - i * 0.36
        ctx.lineTo(cos(a) * 26 * m - 4, sin(a) * 22 * m + flow * 0.4)
        ctx.lineTo(cos(a - 0.18) * 14 * m - 2, sin(a - 0.18) * 13 * m)
      }
      ctx.lineTo(0, 11 * m)
      ctx.fill()
    }
    const open = s.jaw * 0.6
    // lower jaw
    ctx.save()
    ctx.translate(-1, 3)
    ctx.rotate(open)
    ctx.fillStyle = '#6b0d17'
    ctx.beginPath()
    ctx.moveTo(0, -4)
    ctx.lineTo(24, -1)
    ctx.lineTo(0, 5)
    ctx.fill()
    ctx.fillStyle = '#ff8a98'
    ctx.beginPath()
    ctx.ellipse(14, -2, 9, 2.2, -0.12, 0, TAU)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-6, 0)
    ctx.quadraticCurveTo(10, 3, 25, -1)
    ctx.quadraticCurveTo(24, 8, 8, 9)
    ctx.quadraticCurveTo(-4, 10, -6, 0)
    ctx.fill()
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(12 + i * 4.5, 1.4)
      ctx.lineTo(14 + i * 4.5, -3.6)
      ctx.lineTo(16 + i * 4.5, 0.8)
      ctx.fill()
    }
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.moveTo(6, 8)
    ctx.quadraticCurveTo(2, 18, -6 + flow, 20)
    ctx.quadraticCurveTo(-2, 12, -2, 7)
    ctx.fill()
    ctx.restore()
    // skull and snout
    const skull = () => {
      ctx.beginPath()
      ctx.moveTo(-12, 4)
      ctx.bezierCurveTo(-15, -12, 0, -17, 9, -11)
      ctx.quadraticCurveTo(16, -8, 23, -10)
      ctx.bezierCurveTo(33, -11, 34, 1, 26, 2.5)
      ctx.quadraticCurveTo(8, 4, -12, 8)
      ctx.fill()
    }
    ctx.rotate(-open * 0.25)
    ctx.fillStyle = color
    skull()
    const g = ctx.createLinearGradient(0, -14, 0, 6)
    g.addColorStop(0, 'rgba(255,255,255,.35)')
    g.addColorStop(0.5, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(50,0,20,.4)')
    ctx.fillStyle = g
    skull()
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(9 + i * 4, 2.8 - i * 0.1)
      ctx.lineTo(11 + i * 4, i === 4 ? 9.5 : 7)
      ctx.lineTo(13 + i * 4, 2.6 - i * 0.1)
      ctx.fill()
    }
    // horns, brow, nostril, eye
    ctx.strokeStyle = '#fff4cf'
    ctx.lineWidth = 3.4
    ctx.beginPath()
    ctx.moveTo(-2, -12)
    ctx.quadraticCurveTo(-10, -20, -22, -21)
    ctx.moveTo(-12, -18.5)
    ctx.lineTo(-14, -26)
    ctx.stroke()
    ctx.fillStyle = trim
    ctx.beginPath()
    ctx.ellipse(27, -8, 5, 3.6, 0.2, 0, TAU)
    ctx.ellipse(4, -11.5, 8, 3, 0.25, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(5, -6.5, 5, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#15101c'
    ctx.beginPath()
    ctx.arc(6.6, -6.3, 2.7, 0, TAU)
    ctx.arc(28.5, -8, 1.3, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(7.5, -7.4, 0.9, 0, TAU)
    ctx.fill()
    // whiskers
    ctx.strokeStyle = trim
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.moveTo(26, -3)
    ctx.bezierCurveTo(22, 10 + flow, 6, 12 - flow, -10, 17 + flow * 1.5)
    ctx.moveTo(25, -9)
    ctx.bezierCurveTo(20, -22 - flow, 6, -22 + flow, -4, -30 - flow)
    ctx.stroke()
    ctx.restore()
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // With a mouse the pearl rides on the cursor. On a touch screen it is held, so
  // only a touch that lands on it is taken from the page.
  useEffect(() => {
    if (!enabled) return
    const touch = (e: TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const r = ref.current!.getBoundingClientRect()
      const p = e.changedTouches[0]
      if (hypot(p.clientX - r.left - s.px, p.clientY - r.top - s.py) < 34) e.preventDefault()
    }
    window.addEventListener('touchstart', touch, { passive: false })
    return () => window.removeEventListener('touchstart', touch)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={B} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
