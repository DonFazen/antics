import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface YoyoBalloonBobProps extends AnticProps {
  /** The button or bar the balloon hangs from. */
  children?: ReactNode
  /** Balloon colour. Default `"#2f7bff"`. */
  color?: string
  /** Colours of the painted stripes. Default `["#ffffff","#ff4d6d","#ffd23f"]`. */
  stripeColors?: string[]
  /** Balloon width in px. Default 78. */
  size?: number
  /** Length of the elastic at rest, in px. Default 66. */
  length?: number
  /** How far the elastic stretches before the balloon bursts, in px. Default 95. */
  strength?: number
  /** Bounciness, 0 to 1. Default 0.6. */
  bounce?: number
  /** Called when the balloon bursts. */
  onBurst?: () => void
  className?: string
  style?: CSSProperties
}

const TOP = 60
const SIDE = 150
const BELOW = 256
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math

/**
 * A water yo-yo from a festival stall, on an elastic under your button. Bat it,
 * bounce it, slap it against the button, or pull until it bursts. A new one fills up.
 */
export function YoyoBalloonBob({
  children,
  color = '#2f7bff',
  stripeColors = ['#ffffff', '#ff4d6d', '#ffd23f'],
  size = 78,
  length = 66,
  strength = 95,
  bounce = 0.6,
  onBurst,
  className,
  style,
  ...schedule
}: YoyoBalloonBobProps) {
  const enabled = useEnabled(schedule)
  const box = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    x: 0, y: 0, vx: 0, vy: 0,
    held: false,
    gx: 0, gy: 0,
    full: 0.6, // how filled it is, 0 to 1
    dent: 0, dv: 0, // squash along the elastic
    slosh: 0, sv: 0,
    spin: 0, sw: 0,
    knock: 0, kv: 0, // how far the button was knocked
    gone: 0, // seconds until the next one
    key: '',
    drops: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number; c: string }[],
  }).current
  const R = size / 2

  const hit = (x: number, y: number) => !s.gone && hypot(x - s.x, y - s.y) < R + 7
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    s.gx = s.x - x
    s.gy = s.y - y
    s.dv += 5
    return true
  }
  const spray = (x: number, y: number, n: number, v: number, c: string) => {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU)
      const k = rand(0.15, 1) * v
      s.drops.push({ x: x + cos(a) * R * 0.5, y: y + sin(a) * R * 0.5, vx: cos(a) * k + s.vx * 0.25, vy: sin(a) * k - v * 0.3, r: rand(1.6, 5.5), life: rand(0.6, 1.3), c })
    }
    s.drops.splice(0, s.drops.length - 130)
  }
  const burst = () => {
    s.held = false
    spray(s.x, s.y, 70, 430, '')
    spray(s.x, s.y, 12, 520, color)
    s.gone = 0.75
    s.full = 0
    onBurst?.()
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    const ax = w / 2
    const ay = h - BELOW - 2
    const key = `${w} ${h} ${length} ${size}`
    if (s.key !== key) {
      s.key = key
      s.x = ax
      s.y = ay + length + R
    }
    if (!pointer.down) s.held = false
    let over = 0
    if (s.held) {
      const tx = clamp(pointer.x + s.gx, R + 4, w - R - 4)
      let ty = clamp(pointer.y + s.gy, R + 4, h - R * 1.25 - 4)
      // it cannot be pulled through the button
      if (abs(tx - ax) < ax - SIDE + R && ty > TOP - R && ty < ay + R) ty = ay + R
      over = hypot(pointer.x + s.gx - ax, max(ty, pointer.y + s.gy) - ay) - length - R
      const k = reduced ? 1 : min(1, dt * 30)
      s.vx = dt ? ((tx - s.x) * k) / dt : 0
      s.vy = dt ? ((ty - s.y) * k) / dt : 0
      s.x += (tx - s.x) * k
      s.y += (ty - s.y) * k
      if (over > strength) burst()
    } else if (reduced) {
      s.x = ax
      s.y = ay + length + R
    } else if (!s.gone) {
      if (hit(pointer.x, pointer.y) && pointer.inside) {
        s.vx += clamp(pointer.vx, -1400, 1400) * dt * 7
        s.vy += clamp(pointer.vy, -1400, 1400) * dt * 7
      }
      const n = max(1, Math.ceil(dt / 0.006))
      const q = dt / n
      for (let i = 0; i < n; i++) {
        const dx = ax - s.x
        const dy = ay - s.y
        const d = hypot(dx, dy) || 1
        const stretch = max(0, d - length - R + 14)
        const calm = hypot(s.vx, s.vy) < 60 ? 3 : 0
        const drag = Math.exp(-q * (3.6 - bounce * 2.6 + calm))
        s.vx = (s.vx + (dx / d) * stretch * 95 * q) * drag
        s.vy = (s.vy + ((dy / d) * stretch * 95 + 1330) * q) * drag
        s.x += s.vx * q
        s.y += s.vy * q
        // slap against the button
        const nx = clamp(s.x, SIDE, w - SIDE)
        const ny = clamp(s.y, TOP, ay)
        const e = hypot(s.x - nx, s.y - ny)
        if (e < R) {
          const ux = e ? (s.x - nx) / e : 0
          const uy = e ? (s.y - ny) / e : 1
          const v = s.vx * ux + s.vy * uy
          s.x = nx + ux * R
          s.y = ny + uy * R
          if (v < 0) {
            s.vx -= v * ux * (1.1 + bounce * 0.7)
            s.vy -= v * uy * (1.1 + bounce * 0.7)
            if (v < -120) {
              s.dv -= v * 0.012
              s.kv += v * uy * 0.35
              spray(nx, ny, min(9, -v / 90), 150, '')
            }
          }
        }
        if (s.x < R + 2 || s.x > w - R - 2) [s.x, s.vx] = [clamp(s.x, R + 2, w - R - 2), -s.vx * 0.6]
        if (s.y > h - R - 2) [s.y, s.vy] = [h - R - 2, -abs(s.vy) * 0.6]
      }
    }
    if (s.gone) {
      s.gone = max(0, s.gone - (reduced ? 1 : dt))
      if (!s.gone) {
        s.x = ax
        s.y = ay + 30
        s.vx = s.vy = 0
        s.dv = 6
      }
    } else if (s.full < 1) s.full = reduced ? 1 : min(1, s.full + dt * 1.5)

    // jelly: the skin, the water inside, and the button that got slapped
    if (!reduced) {
      const pull = clamp(-over * 0.0024, -0.3, 0)
      s.dv += ((pull - s.dent) * 420 - s.dv * 9) * dt
      s.dent = clamp(s.dent + s.dv * dt, -0.36, 0.36)
      s.sv += (clamp(s.vx * 0.0011, -0.6, 0.6) - s.slosh) * 150 * dt - s.sv * 3.5 * dt
      s.slosh += s.sv * dt
      s.sw += (s.vx * 0.02 - s.sw * 1.6) * dt
      s.spin += s.sw * dt * 4
      s.kv += (-s.knock * 700 - s.kv * 17) * dt
      s.knock = clamp(s.knock + s.kv * dt, -9, 9)
      if (box.current) box.current.style.transform = abs(s.knock) > 0.05 ? `translateY(${s.knock.toFixed(2)}px)` : ''
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = 'round'
    const d = hypot(s.x - ax, s.y - ay) || 1
    const ang = atan2(s.y - ay, s.x - ax) - PI / 2
    const neck = s.gone ? length * 0.5 : max(0, d - R * (1 + s.dent) * 1.06 - 6)
    const ex = ax - sin(ang) * neck
    const ey = ay + cos(ang) * neck
    // elastic: thin when stretched, loopy when slack
    const slack = s.gone ? 0 : max(0, length - neck)
    ctx.strokeStyle = '#fff3d6'
    ctx.lineWidth = clamp(3.2 * (length / max(length, neck)), 1.1, 3.2)
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 2
    ctx.beginPath()
    ctx.ellipse(ax, ay + 5, 5, 6, 0, 0, TAU)
    ctx.moveTo(ax, ay + 11)
    ctx.bezierCurveTo(ax + slack * 0.7, ay + neck * 0.35 + slack * 0.3, ex - slack * 0.7, ay + neck * 0.7 + slack * 0.3, ex, ey)
    ctx.stroke()
    ctx.shadowBlur = 0
    if (!s.gone) balloon(ctx, ang, t)

    for (const p of s.drops) {
      p.life -= dt
      p.vy += 1150 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const a = atan2(p.vy, p.vx)
      const k = 1 + min(1.4, hypot(p.vx, p.vy) / 420)
      ctx.globalAlpha = clamp(p.life * 3, 0, 1) * clamp((h - p.y) / 30, 0, 1)
      ctx.fillStyle = p.c || '#9fd8ff'
      ctx.beginPath()
      ctx.ellipse(p.x, p.y, p.r * k, p.r * (p.c ? 1.5 : 1 / k), a, 0, TAU)
      ctx.fill()
      if (p.c || p.r < 3) continue
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      ctx.beginPath()
      ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.28, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.drops = reduced ? [] : s.drops.filter((p) => p.life > 0 && p.y < h)

    const still = abs(s.vx) + abs(s.vy) < 4 && abs(s.dv) + abs(s.sv) < 0.03 && abs(s.kv) < 1 && abs(s.sw) < 0.02
    return !reduced && (s.held || !!s.gone || s.full < 1 || !!s.drops.length || !still || (hot && hypot(pointer.vx, pointer.vy) > 5))
  }

  const balloon = (ctx: CanvasRenderingContext2D, ang: number, t: number) => {
    const r = R * (0.35 + 0.65 * (1 - (1 - s.full) ** 3))
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.rotate(ang)
    ctx.scale(1 + s.dent * 0.8, 1 - s.dent)
    // neck and knot
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-3, -r * 1.12 - 5)
    ctx.lineTo(3, -r * 1.12 - 5)
    ctx.lineTo(r * 0.3, -r * 0.9)
    ctx.lineTo(-r * 0.3, -r * 0.9)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, -r * 1.12 - 3, 5, 3, 0, 0, TAU)
    ctx.fill()
    const skin = () => {
      ctx.beginPath()
      ctx.moveTo(0, -r * 1.1)
      ctx.bezierCurveTo(r * 0.65, -r * 1.06, r * 1.02, -r * 0.55, r, 0.02 * r)
      ctx.bezierCurveTo(r, r * 0.6, r * 0.55, r, 0, r)
      ctx.bezierCurveTo(-r * 0.55, r, -r, r * 0.6, -r, 0.02 * r)
      ctx.bezierCurveTo(-r * 1.02, -r * 0.55, -r * 0.65, -r * 1.06, 0, -r * 1.1)
    }
    skin()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = color
    ctx.fillRect(-r * 1.1, -r * 1.2, r * 2.2, r * 2.4)
    // painted swirls that travel round as it turns
    stripeColors.slice(0, 6).forEach((c, i, all) => {
      ctx.strokeStyle = c
      ctx.lineWidth = r * (0.24 - all.length * 0.022)
      ctx.beginPath()
      for (let k = 0; k <= 16; k++) {
        const u = k / 8 - 1
        const x = r * 1.05 * sin((u * PI) / 2)
        const y = r * ((i + 0.5) / all.length - 0.5) * 1.55 * (1 - 0.12 * u * u) + sin(u * 3.2 + s.spin + i * 0.9) * r * 0.15 + r * 0.1 * (1 - u * u)
        if (k) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
      ctx.stroke()
    })
    // the water line, always level
    ctx.save()
    ctx.rotate(-ang + s.slosh)
    ctx.fillStyle = 'rgba(0,20,70,.2)'
    ctx.beginPath()
    const wave = clamp(abs(s.sv) * 1.6, 0, 5)
    ctx.moveTo(-r * 1.5, -r * 0.3)
    for (let k = -6; k <= 6; k++) ctx.lineTo((k / 6) * r * 1.4, -r * 0.32 + sin(k + t * 14) * wave)
    ctx.lineTo(r * 1.5, r * 1.5)
    ctx.lineTo(-r * 1.5, r * 1.5)
    ctx.fill()
    ctx.restore()
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.2)
    g.addColorStop(0, 'rgba(255,255,255,.5)')
    g.addColorStop(0.35, 'rgba(255,255,255,.06)')
    g.addColorStop(0.75, 'rgba(0,10,50,.08)')
    g.addColorStop(1, 'rgba(0,8,45,.55)')
    ctx.fillStyle = g
    ctx.fillRect(-r * 1.2, -r * 1.3, r * 2.4, r * 2.6)
    // light through the bottom
    ctx.fillStyle = 'rgba(255,255,255,.2)'
    ctx.beginPath()
    ctx.ellipse(r * 0.25, r * 0.66, r * 0.42, r * 0.17, -0.4, 0, TAU)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,.88)'
    ctx.beginPath()
    ctx.ellipse(-r * 0.44, -r * 0.5, r * 0.13, r * 0.25, 0.65, 0, TAU)
    ctx.ellipse(-r * 0.66, -r * 0.14, r * 0.05, r * 0.08, 0.3, 0, TAU)
    ctx.fill()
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
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={{ width: 'fit-content', ...style }}>
      <div ref={box}>{children}</div>
    </AnticHost>
  )
}
