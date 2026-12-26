import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, pick, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface HighFiveHandsMeetProps extends AnticProps {
  /** Avatar of the one who gives the praise, on the left. */
  giver: ReactNode
  /** Avatar of the one who gets it, on the right. */
  receiver: ReactNode
  /** Goes up by one for every high five to play. Default 0. */
  praise?: number
  /** Height of a hand in px. Default 78. */
  size?: number
  /** Skin colour of the left hand. Default `"#f0b48a"`. */
  leftHand?: string
  /** Skin colour of the right hand. Default `"#a9683f"`. */
  rightHand?: string
  /** Sleeve colour on the left. Default `"#4f8cff"`. */
  leftSleeve?: string
  /** Sleeve colour on the right. Default `"#ff6b81"`. */
  rightSleeve?: string
  /** Colours of the clap. */
  sparkColors?: string[]
  /** Called when the hands meet, with the force from 0 to 1. */
  onClap?: (force: number) => void
  className?: string
  style?: CSSProperties
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  r: number
  age: number
  color: string
}

const COLORS = ['#ffd166', '#ffffff', '#ff8fab', '#7ee0ff']
const PAD = 150 // canvas margin above and below
const { abs, cos, exp, max, min, PI, sin } = Math

/**
 * Two avatars with their hands up. Pull a hand back and let go, or swing it
 * across: they smack together in the middle with a burst. The harder, the bigger.
 */
export function HighFiveHandsMeet({
  giver,
  receiver,
  praise = 0,
  size = 78,
  leftHand = '#f0b48a',
  rightHand = '#a9683f',
  leftSleeve = '#4f8cff',
  rightSleeve = '#ff6b81',
  sparkColors = COLORS,
  onClap,
  className,
  style,
  ...schedule
}: HighFiveHandsMeetProps) {
  const enabled = useEnabled(schedule)
  const faces = useRef<(HTMLDivElement | null)[]>([null, null])
  const hits = useRef<(HTMLButtonElement | null)[]>([null, null])
  const s = useRef({
    // how far each hand has come: 0 at rest, 1 in the middle, below 0 pulled back
    d: [0, 0],
    v: [0, 0],
    dy: 0,
    held: -1,
    grab: 0,
    gy: 0,
    from: 0,
    go: 0, // force of the clap on its way, 0 when none
    wind: 0, // seconds left of winding up
    stick: 0, // seconds they stay pressed together
    met: false,
    flash: 1,
    force: 0,
    wave: 0,
    seen: praise,
    sparks: [] as Spark[],
  }).current

  const go = (force: number, wind = 0.16) => {
    s.go = clamp(force, 0.25, 1)
    s.wind = wind
    wake()
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const Z = size
    const cy = h / 2
    const cx = w / 2
    const fw = faces.current[0]?.offsetWidth ?? 60
    // rest just outside the avatars, meet palm to palm in the middle
    const rest = [min(fw + Z * 0.42, cx - Z * 0.3), max(w - fw - Z * 0.42, cx + Z * 0.3)]
    const meet = [cx - Z * 0.24, cx + Z * 0.24]
    const reach = max(20, meet[0] - rest[0])
    let busy = false

    const clap = (force: number) => {
      s.met = true
      s.go = 0
      s.stick = 0.13
      s.d = [1, 1]
      s.v = [0, 0]
      s.flash = 0
      s.force = force
      if (!reduced) {
        for (let i = 0; i < 14 + force * 34 && s.sparks.length < 90; i++) {
          const a = rand(0, 6.28)
          const v = rand(120, 300 + force * 420)
          s.sparks.push({ x: cx, y: cy + s.dy - Z * 0.2, vx: cos(a) * v, vy: sin(a) * v - 60, a: rand(0, 6), r: rand(3, 5 + force * 5), age: 0, color: pick(sparkColors.length ? sparkColors : COLORS) })
        }
        faces.current.forEach((el, i) => {
          const k = (i ? 1 : -1) * (5 + force * 13)
          el?.animate([{ transform: 'none' }, { transform: `translateX(${k}px) rotate(${k * 0.7}deg)` }, { transform: `translateX(${k * -0.35}px)` }, { transform: 'none' }], { duration: 420, easing: 'ease-out' })
        })
      }
      onClap?.(force)
    }

    if (s.held >= 0) {
      busy = true
      const i = s.held
      const sign = i ? -1 : 1
      const to = clamp(s.from + ((pointer.x - s.grab) * sign) / reach, -0.42, 1.05)
      const was = s.d[i]
      s.d[i] += (to - s.d[i]) * min(1, dt * 32)
      s.v[i] = (s.d[i] - was) / max(dt, 0.004)
      s.dy += (clamp(pointer.y - s.gy, -60, 60) - s.dy) * min(1, dt * 20)
      // the other one comes to meet it, and pulls back with it
      const o = 1 - i
      s.d[o] += (s.d[i] - s.d[o]) * min(1, dt * 14)
      if (s.d[i] < 0.6) s.met = false
      if (s.d[i] >= 0.97 && !s.met) clap(clamp(abs(s.v[i]) / 7, 0.3, 1))
      if (!pointer.down) {
        s.held = -1
        // let go when pulled back, or just tapped
        if (s.d[i] < 0.12) go(0.35 + max(0, -s.d[i]) * 1.6, 0.05)
      }
    } else if (s.go) {
      busy = true
      if (reduced) clap(s.go)
      else if (s.wind > 0) {
        s.wind -= dt
        for (const i of [0, 1]) s.d[i] += (-0.3 - 0.12 * s.go - s.d[i]) * min(1, dt * 16)
      } else {
        for (const i of [0, 1]) {
          s.v[i] += (60 + 110 * s.go) * dt
          s.d[i] += s.v[i] * dt
        }
        if (s.d[0] >= 1 || s.d[1] >= 1) clap(s.go)
      }
    } else if (s.stick > 0) {
      s.stick -= dt
      busy = true
    } else {
      for (const i of [0, 1]) {
        if (reduced) s.d[i] = 0
        s.v[i] += (-s.d[i] * 120 - s.v[i] * 10) * dt
        s.d[i] += s.v[i] * dt
        if (abs(s.d[i]) + abs(s.v[i]) > 0.01) busy = true
      }
      s.met = false
    }
    if (s.held < 0) s.dy *= exp(-dt * 9)
    s.wave = max(0, s.wave - dt)

    /* flash behind the hands */
    s.flash = min(1, s.flash + dt * 3)
    if (s.flash < 1 && !reduced) {
      busy = true
      const u = 1 - (1 - s.flash) ** 3
      const r = Z * (0.5 + s.force * 0.9) * (0.45 + 0.55 * u)
      ctx.save()
      ctx.translate(cx, cy + s.dy - Z * 0.2)
      ctx.globalAlpha = 1 - s.flash
      ;[sparkColors[0] || COLORS[0], '#fff'].forEach((c, k) => {
        ctx.fillStyle = c
        ctx.beginPath()
        for (let i = 0; i < 24; i++) {
          const q = (i % 2 ? 0.5 : 0.85 + 0.3 * sin(i * 5)) * r * (k ? 0.6 : 1)
          ctx.lineTo(cos((i * PI) / 12) * q, sin((i * PI) / 12) * q)
        }
        ctx.fill()
      })
      ctx.restore()
    }

    const still = s.stick > 0 ? sin(t * 90) * 2.2 * s.force : 0
    for (const i of [0, 1]) {
      const side = i ? -1 : 1
      const hx = rest[i] + (meet[i] - rest[i]) * s.d[i] + still
      const hy = cy + s.dy * (0.4 + 0.6 * clamp(s.d[i], 0, 1)) + (s.d[i] < 0 ? -s.d[i] * -8 : 0)
      arm(ctx, i ? w - fw * 0.55 : fw * 0.55, hx, hy, side, i ? rightHand : leftHand, i ? rightSleeve : leftSleeve, s.d[i], s.wave * sin(t * 15 + i * 2) * 0.22)
      const el = hits.current[i]
      if (el) el.style.transform = `translate(${hx - Z * 0.45}px,${hy - PAD - Z * 0.72}px)`
    }

    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i]
      p.age += dt * 1.5
      if (p.age > 1) {
        s.sparks.splice(i, 1)
        continue
      }
      p.vx *= exp(-dt * 2.4)
      p.vy = p.vy * exp(-dt * 2.4) + 420 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.a += dt * 7
      ctx.globalAlpha = min(1, 2 * (1 - p.age))
      ctx.fillStyle = p.color
      ctx.beginPath()
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? p.r * 0.45 : p.r
        ctx.lineTo(p.x + cos(p.a + (k * PI) / 5) * r, p.y + sin(p.a + (k * PI) / 5) * r)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return reduced ? s.go > 0 || s.stick > 0 || s.met : busy || s.wave > 0 || abs(s.dy) > 0.3 || s.sparks.length > 0
  }

  /** Sleeve, cuff and an open hand with its fingers up. `side` is 1 when it reaches to the right. */
  const arm = (ctx: CanvasRenderingContext2D, sx: number, x: number, y: number, side: number, skin: string, sleeve: string, d: number, wave: number) => {
    const k = size / 100
    const wx = x - side * 14 * k
    const wy = y + 26 * k
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // the forearm comes up from beside the avatar
    const limb = (width: number, stroke: string, to: number) => {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width * k
      ctx.beginPath()
      ctx.moveTo(sx, y + 40 * k)
      ctx.quadraticCurveTo(sx + (wx - sx) * 0.62, y + 58 * k, wx + (sx - wx) * to, wy + 4 * k + to * 26 * k)
      ctx.stroke()
    }
    limb(21, skin, 0)
    limb(30, sleeve, 0.22)
    ctx.save()
    ctx.translate(wx, wy)
    // cocked back when wound up, square on when it lands
    ctx.rotate(side * (0.28 - clamp(d, -0.5, 1) * 0.16 + (d < 0 ? d * 0.9 : 0)) + wave)
    ctx.scale(side * k, k)
    const finger = (x0: number, y0: number, x1: number, y1: number, width: number, stroke: string) => {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }
    // the same strokes twice: a dark outline, then the skin
    for (const [grow, stroke] of [[4.5, 'rgba(40,15,10,.55)'], [0, skin]] as const) {
      finger(-15, -36, -21, -62, 12.5 + grow, stroke)
      finger(-3, -40, -5, -74, 13.5 + grow, stroke)
      finger(9, -39, 12, -70, 13 + grow, stroke)
      finger(20, -32, 28, -55, 11.5 + grow, stroke)
      finger(-15, -12, -36, -31, 14 + grow, stroke)
      ctx.fillStyle = stroke
      ctx.beginPath()
      ctx.roundRect(-23 - grow / 2, -46 - grow / 2, 48 + grow, 50 + grow, 17)
      ctx.fill()
    }
    // creases of the palm
    ctx.strokeStyle = 'rgba(60,20,10,.28)'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-15, -26)
    ctx.quadraticCurveTo(0, -20, 18, -29)
    ctx.moveTo(-13, -16)
    ctx.quadraticCurveTo(-1, -14, 3, -1)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.3)'
    ctx.lineWidth = 3
    for (const [a, b, c, e] of [[-22, -50, -24, -61], [-7, -54, -8, -73], [8, -54, 9, -69]]) {
      ctx.beginPath()
      ctx.moveTo(a, b)
      ctx.lineTo(c, e)
      ctx.stroke()
    }
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => {
    if (praise > s.seen) go(0.8)
    s.seen = praise
  }, [praise])
  useEffect(() => {
    s.wave = 1.6
    wake()
  }, [enabled])

  const button = (i: number) => (
    <button
      ref={(el) => void (hits.current[i] = el)}
      type="button"
      aria-label={i ? 'High five back' : 'High five'}
      onPointerDown={(e) => {
        if (e.button || s.go || s.stick > 0) return
        s.held = i
        s.grab = e.clientX - ref.current!.getBoundingClientRect().left
        s.gy = e.clientY - ref.current!.getBoundingClientRect().top
        s.from = s.d[i]
        wake()
      }}
      onClick={(e) => !e.detail && !s.go && go(0.8)}
      style={{ position: 'absolute', left: 0, top: 0, width: size * 0.9, height: size * 1.2, padding: 0, border: 0, borderRadius: 24, background: 'none', cursor: 'grab', touchAction: 'none', zIndex: 2 }}
    />
  )

  return (
    <AnticHost canvasRef={ref} bleed={[PAD, 0, PAD, 0]} className={className} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...style }}>
      <div ref={(el) => void (faces.current[0] = el)}>{giver}</div>
      <div ref={(el) => void (faces.current[1] = el)}>{receiver}</div>
      {enabled && button(0)}
      {enabled && button(1)}
    </AnticHost>
  )
}
