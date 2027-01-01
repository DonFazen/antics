import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface StarLanternGlowProps extends AnticProps {
  /** The card the lantern lights up. */
  children?: ReactNode
  /** Cellophane colours, one for each point of the star. */
  colors?: string[]
  /** Colour of the ring, tassels and string. Default `"#ffd45e"`. */
  trim?: string
  /** Radius of the star in px. Default 56. */
  size?: number
  /** How bright the light on the card is, 0 to 1. Default 0.5. */
  brightness?: number
  /** Start with the candle lit. Default true. */
  lit?: boolean
  /** Called when a tap lights the candle or puts it out. */
  onLight?: (lit: boolean) => void
  className?: string
  style?: CSSProperties
}

const TOP = 192
const SIDE = 40
const BELOW = 20
const LEN = 46 // string
const { sin, cos, abs, min, max, hypot, atan2, sign, PI } = Math

/**
 * A cellophane star lantern hangs from a bamboo stick over the card. Flick it and it
 * whirls on its string, sweeping coloured beams across the card. Tap to light the
 * candle or blow it out.
 */
export function StarLanternGlow({
  children,
  colors = ['#ff3b4e', '#ffb300', '#28c76f', '#2f9bff', '#c04dff'],
  trim = '#ffd45e',
  size = 56,
  brightness = 0.5,
  lit = true,
  onLight,
  className,
  style,
  ...schedule
}: StarLanternGlowProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: 0, y: 0, vx: 0, vy: 0, // middle of the star
    held: false,
    moved: 0,
    gx: 0, gy: 0,
    yaw: 0.5, spin: 0, // turning on the string
    on: lit, flame: lit ? 1 : 0,
    key: '',
    bits: [] as { x: number; y: number; vx: number; vy: number; life: number; r: number; c: string }[],
  }).current

  const hit = (x: number, y: number) => hypot(x - s.x, y - s.y) < size * 1.08
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    s.moved = 0
    s.gx = s.x - x
    s.gy = s.y - y
    return true
  }
  const color = (i: number) => colors[i % max(1, colors.length)] ?? '#ff3b4e'

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const tip = [w / 2 + clamp(w * 0.08, 0, 40), 16]
    const long = LEN + size
    const key = `${w} ${size}`
    if (s.key !== key) {
      s.key = key
      s.x = tip[0]
      s.y = tip[1] + long
      s.spin = reduced ? 0 : 3
    }
    if (s.held && !pointer.down) {
      s.held = false
      if (s.moved < 7) {
        s.on = !s.on
        onLight?.(s.on)
        s.spin += 2.5
        for (let i = 0; i < 9; i++) s.bits.push({ x: s.x, y: s.y, vx: rand(-25, 25), vy: rand(-90, -30), life: rand(0.7, 1.3), r: rand(3, 7), c: s.on ? '#ffd98a' : '#aab0bd' })
      } else s.spin += clamp(pointer.vx * 0.016, -26, 26)
    }
    if (s.held) {
      s.moved += hypot(pointer.vx, pointer.vy) * dt
      // no further than the string reaches
      let tx = pointer.x + s.gx - tip[0]
      let ty = pointer.y + s.gy - tip[1]
      const d = hypot(tx, ty) || 1
      const cap = long * 1.35
      if (d > cap) [tx, ty] = [(tx / d) * cap, (ty / d) * cap]
      const k = reduced ? 1 : min(1, dt * 28)
      const mx = clamp(tip[0] + tx, size + 6, w - size - 6) - s.x
      const my = clamp(tip[1] + ty, size + 6, h - size) - s.y
      s.x += mx * k
      s.y += my * k
      if (dt) {
        s.vx = clamp((mx * k) / dt, -1500, 1500)
        s.vy = clamp((my * k) / dt, -1500, 1500)
      }
      s.spin += s.vx * dt * 0.05
    } else if (reduced) {
      s.x = tip[0]
      s.y = tip[1] + long
      s.spin = 0
    } else {
      if (pointer.inside && hit(pointer.x, pointer.y)) {
        s.vx += clamp(pointer.vx, -1200, 1200) * dt * 3
        s.spin += clamp(pointer.vx, -1200, 1200) * dt * 0.06
      }
      const n = max(1, Math.ceil(dt / 0.008))
      const q = dt / n
      for (let i = 0; i < n; i++) {
        const dx = tip[0] - s.x
        const dy = tip[1] - s.y
        const d = hypot(dx, dy) || 1
        const pull = max(0, d - long) * 420
        const drag = Math.exp(-q * (hypot(s.vx, s.vy) < 40 ? 3 : 1.5))
        s.vx = (s.vx + (dx / d) * pull * q) * drag
        s.vy = (s.vy + ((dy / d) * pull + 1500) * q) * drag
        // the string does not bounce
        if (d > long) {
          const v = (s.vx * dx + s.vy * dy) / d
          s.vx -= (dx / d) * v * min(1, q * 14)
          s.vy -= (dy / d) * v * min(1, q * 14)
        }
        s.x = clamp(s.x + s.vx * q, size + 4, w - size - 4)
        s.y += s.vy * q
      }
    }
    s.spin = clamp(s.spin, -30, 30) * Math.exp(-dt * (abs(s.spin) < 1.2 ? 2.4 : 0.75))
    // as it slows, the star turns to face you
    if (abs(s.spin) < 3 && !reduced) s.spin -= sin(s.yaw * 2) * 9 * dt
    s.yaw = reduced ? 0 : s.yaw + s.spin * dt
    s.flame += ((s.on ? 1 : 0) - s.flame) * (reduced ? 1 : min(1, dt * 7))
    const whirl = clamp((abs(s.spin) - 3) / 14, 0, 1)
    if (whirl > 0.25 && s.on && rand() < whirl * 0.7 && s.bits.length < 60) {
      const a = rand(0, TAU)
      s.bits.push({ x: s.x + cos(a) * size, y: s.y + sin(a) * size * 0.8, vx: cos(a) * 130 * sign(s.spin), vy: sin(a) * 60 - 30, life: rand(0.4, 0.9), r: rand(1.4, 3), c: color((rand(0, 5) | 0)) })
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const wick = s.flame * (reduced ? 1 : 0.94 + sin(t * 17) * 0.03 * (1 + whirl * 2) + sin(t * 29) * 0.03)

    // ---- light falling on the card, one beam for each colour
    if (wick > 0.02) {
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(SIDE, TOP, w - SIDE * 2, h - TOP - BELOW, 12)
      ctx.clip()
      const far = hypot(w, h)
      for (let i = 0; i < 5; i++) {
        // as the star turns, each point's beam swings from side to side
        const a = s.yaw + (i * TAU) / 5
        const facing = cos(a)
        if (facing < -0.35) continue
        const dir = PI / 2 + sin(a) * 1.15 + (s.x - tip[0]) * -0.003
        const wide = 0.36
        const g = ctx.createRadialGradient(s.x, s.y, size * 0.5, s.x, s.y, far * 0.72)
        g.addColorStop(0, color(i))
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        // laid on in layers, so the edges are soft
        ctx.globalAlpha = clamp(brightness * wick * (0.24 + whirl * 0.16) * (0.4 + facing * 0.6), 0, 1)
        for (let k = 1; k < 6; k++) {
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.arc(s.x, s.y, far, dir - (wide * k) / 5, dir + (wide * k) / 5)
          ctx.fill()
        }
      }
      ctx.restore()
      const g = ctx.createRadialGradient(s.x, s.y, size * 0.2, s.x, s.y, size * 2.3)
      g.addColorStop(0, 'rgba(255,190,90,.6)')
      g.addColorStop(1, 'rgba(255,150,60,0)')
      ctx.globalAlpha = wick * (0.55 + whirl * 0.35)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(s.x, s.y, size * 2.3, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // ---- bamboo stick, planted behind the card
    const bend = clamp((s.x - tip[0]) * 0.05, -8, 8)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, TOP)
    ctx.clip()
    for (const [lw, c] of [[7, '#6d5320'], [3.4, '#cfae5a']] as const) {
      ctx.lineWidth = lw
      ctx.strokeStyle = c
      ctx.beginPath()
      ctx.moveTo(tip[0] - 128, TOP + 12)
      ctx.quadraticCurveTo(tip[0] - 96, 26, tip[0] + bend, tip[1])
      ctx.stroke()
    }
    ctx.restore()
    const ang = atan2(s.x - tip[0], s.y - tip[1])
    ctx.strokeStyle = trim
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(tip[0] + bend, tip[1])
    ctx.quadraticCurveTo((tip[0] + s.x) / 2, (tip[1] + s.y - size) / 2 + max(0, long - hypot(s.x - tip[0], s.y - tip[1])) * 0.5, s.x - sin(ang) * size, s.y - cos(ang) * size)
    ctx.stroke()
    star(ctx, -ang, wick)
    for (const b of s.bits) {
      b.life -= dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vx *= 1 - 1.5 * dt
      ctx.globalAlpha = clamp(b.life * 1.6, 0, 1) * (b.r > 3 ? 0.4 : 1)
      ctx.fillStyle = b.c
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return (
      !reduced && (s.held || !!s.bits.length || abs(s.spin) > 0.03 || abs(sin(s.yaw)) > 0.03 || hypot(s.vx, s.vy) > 3 || abs(s.flame - (s.on ? 1 : 0)) > 0.01 || (hot && abs(pointer.vx) > 5))
    )
  }

  const star = (ctx: CanvasRenderingContext2D, ang: number, wick: number) => {
    const R = size
    const r = R * 0.42
    const face = cos(s.yaw)
    const squash = sign(face || 1) * max(0.1, abs(face))
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(ang)
    // tassels hang from the two lower points
    ctx.strokeStyle = trim
    ctx.lineWidth = 1.5
    for (const d of [-1, 1]) {
      const x = d * R * 0.58 * squash
      for (let i = -2; i < 3; i++) {
        ctx.beginPath()
        ctx.moveTo(x, R * 0.8)
        ctx.quadraticCurveTo(x + i * 1.2, R, x + i * 2 - clamp(s.vx * 0.012, -9, 9) + s.spin * 0.5, R * 1.28)
        ctx.stroke()
      }
    }
    ctx.scale(squash, 1)
    ctx.strokeStyle = trim
    ctx.lineWidth = 3.4
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.92, 0, TAU)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(90,50,10,.4)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.95, 0, TAU)
    ctx.stroke()
    const at = (k: number, q: number) => [cos((k * TAU) / 10 - PI / 2) * q, sin((k * TAU) / 10 - PI / 2) * q] as const
    for (let i = 0; i < 5; i++) {
      // each point is two facets folded along the middle
      for (const d of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(...at(i * 2, R))
        ctx.lineTo(...at(i * 2 + d, r))
        ctx.closePath()
        ctx.fillStyle = color(i)
        ctx.fill()
        ctx.fillStyle = (d < 0) === face > 0 ? 'rgba(255,255,255,.2)' : 'rgba(20,0,30,.24)'
        ctx.fill()
        ctx.fillStyle = `rgba(20,10,40,${0.42 * (1 - wick)})`
        ctx.fill()
      }
    }
    // the candle shining through
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.85)
    g.addColorStop(0, `rgba(255,250,215,${wick})`)
    g.addColorStop(0.3, `rgba(255,220,130,${0.65 * wick})`)
    g.addColorStop(1, 'rgba(255,190,90,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    for (let k = 0; k < 10; k++) ctx.lineTo(...at(k, k % 2 ? r : R))
    ctx.closePath()
    ctx.fill()
    // bamboo frame
    ctx.strokeStyle = '#8a5a20'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,225,160,.75)'
    ctx.lineWidth = 0.9
    ctx.stroke()
    ctx.strokeStyle = 'rgba(110,65,20,.55)'
    ctx.beginPath()
    for (let k = 0; k < 10; k++) {
      ctx.moveTo(0, 0)
      ctx.lineTo(...at(k, k % 2 ? r : R))
    }
    ctx.stroke()
    ctx.fillStyle = trim
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.arc(...at(i * 2, R), 3, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.on = lit
    wake()
  }, [lit])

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
