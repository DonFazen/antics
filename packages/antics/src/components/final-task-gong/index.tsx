import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface FinalTaskGongProps extends AnticProps {
  /** The card or list the gong stands on. */
  children: ReactNode
  /** Set it to true when the last task is done: the gong comes up and is struck. */
  done?: boolean
  /** Height of the gong stand in px. Default 150. */
  size?: number
  /** Gong colour. Default `"#e8b04a"`. */
  color?: string
  /** Colour of the wooden stand. Default `"#a83232"`. */
  stand?: string
  /** Colour of the shock waves. Default `"#ffd98a"`. */
  wave?: string
  /** How hard the card shakes, 0 to 1. Default 0.6. */
  shake?: number
  /** Play a soft gong sound. Default false. */
  sound?: boolean
  /** Called on every strike. */
  onStrike?: () => void
  className?: string
  style?: CSSProperties
}

const SIDE = 90
const HEAD = 70 // canvas above the stand
const FOOT = 60
const { abs, exp, max, min, PI, sin, cos } = Math

/**
 * A gong on a lacquered stand rises from behind the card when the last task is
 * done and sounds one big strike. Hit it again as often as you like: the
 * shock waves roll over the card and make it tremble.
 */
export function FinalTaskGong({
  children,
  done = false,
  size = 150,
  color = '#e8b04a',
  stand = '#a83232',
  wave = '#ffd98a',
  shake = 0.6,
  sound = false,
  onStrike,
  className,
  style,
  ...schedule
}: FinalTaskGongProps) {
  const enabled = useEnabled(schedule)
  const body = useRef<HTMLDivElement | null>(null)
  const hit = useRef<HTMLButtonElement | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const s = useRef({
    up: 0.14, // how far the stand has come up, 0 to 1
    vup: 0,
    due: false, // still owes the first strike
    a: 0, // swing of the gong
    va: 0,
    hum: 0, // how much it still vibrates
    swing: -1, // seconds into the mallet's stroke
    hx: 0.4, // where the mallet lands, in gong radii
    hy: 0,
    waves: [] as { r: number; p: number }[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; age: number }[],
  }).current

  const strike = (hx = 0.35, hy = 0.05) => {
    s.hx = clamp(hx, -0.85, 0.85)
    s.hy = clamp(hy, -0.7, 0.7)
    s.swing = 0
    if (sound) boom()
    wake()
  }

  const boom = () => {
    const ac = (audio.current ??= new AudioContext())
    const t = ac.currentTime + 0.06
    ;[1, 1.48, 2.05, 2.72, 3.9].forEach((k, i) => {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.frequency.setValueAtTime(98 * k, t)
      o.frequency.linearRampToValueAtTime(94 * k, t + 1.5)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.11 / (i + 1), t + 0.02 + i * 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4 - i * 0.5)
      o.connect(g).connect(ac.destination)
      o.start(t)
      o.stop(t + 3.5)
    })
  }

  const draw = ({ ctx, w, h, dt, t, reduced }: Frame) => {
    const S = size
    const R = S * 0.37
    const ground = S + HEAD // top edge of the card
    const cx = w / 2
    ctx.clearRect(0, 0, w, h)

    /* the stand comes up on a spring */
    const goal = done ? 1 : 0.14
    if (reduced) s.up = goal
    s.vup += ((goal - s.up) * 90 - s.vup * 11) * dt
    s.up += s.vup * dt
    if (s.due && done && s.up > 0.9) {
      s.due = false
      strike()
    }

    if (s.swing >= 0) {
      const before = s.swing
      s.swing += dt
      if (before < 0.075 && s.swing >= 0.075) {
        const push = s.hx > 0 ? 1 : -1
        s.va += push * 3.4
        s.hum = min(1.5, s.hum + 1)
        if (s.waves.length < 6) s.waves.push({ r: R * 0.6, p: 1 }, { r: R * 0.1, p: 0.6 })
        if (!reduced)
          for (let i = 0; i < 16; i++) {
            const a = rand(0, 6.3)
            const v = rand(120, 380)
            if (s.sparks.length < 48) s.sparks.push({ x: cx + s.hx * R, y: ground - S * 0.47 + s.hy * R, vx: cos(a) * v, vy: sin(a) * v - 90, age: 0 })
          }
        onStrike?.()
      }
      if (s.swing > 0.6) s.swing = -1
    }
    s.va += (-s.a * 60 - s.va * 1.9) * dt
    s.a = reduced ? 0 : clamp(s.a + s.va * dt, -0.4, 0.4)
    s.hum *= exp(-dt * 1.5)
    if (s.hum < 0.02) s.hum = 0

    const el = body.current
    if (el) {
      const q = reduced ? 0 : s.hum * shake * 5
      el.style.transform = q > 0.05 ? `translate(${(sin(t * 71) * q).toFixed(2)}px,${(cos(t * 83) * q * 0.7).toFixed(2)}px) rotate(${(sin(t * 57) * q * 0.06).toFixed(3)}deg)` : ''
    }

    /* everything but the waves stays behind the card's top edge */
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, ground)
    ctx.clip()
    ctx.translate(cx, ground + (1 - s.up) * (S + 4))
    const post = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.fillStyle = stand
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.22)'
      ctx.fillRect(x + (w > h ? 6 : w * 0.18), y + (w > h ? 2 : 0), w > h ? w - 12 : w * 0.2, w > h ? h * 0.2 : h)
      ctx.fillStyle = 'rgba(20,0,10,.3)'
      ctx.fillRect(x + (w > h ? 4 : w * 0.7), y + (w > h ? h * 0.68 : 0), w > h ? w - 8 : w * 0.3, w > h ? h * 0.32 : h)
    }
    for (const d of [-1, 1]) {
      post(d * S * 0.52 - S * 0.035, -S * 0.93, S * 0.07, S, 3)
      post(d * S * 0.52 - S * 0.11, -S * 0.06, S * 0.22, S * 0.08, 4)
    }
    // the beam, with turned-up ends
    post(-S * 0.62, -S * 0.95, S * 1.24, S * 0.085, 5)
    ctx.fillStyle = color
    for (const d of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(d * S * 0.62, -S * 0.95, S * 0.045, 0, 7)
      ctx.fill()
    }

    ctx.save()
    ctx.translate(0, -S * 0.88)
    ctx.rotate(s.a)
    ctx.strokeStyle = '#e9d8b4'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    for (const d of [-1, 1]) {
      ctx.moveTo(d * S * 0.2, 0)
      ctx.lineTo(d * R * 0.5, S * 0.41 - R * 0.86)
    }
    ctx.stroke()
    ctx.translate(sin(t * 90) * s.hum * 1.8, S * 0.41)
    disc(ctx, R, reduced ? 0 : s.hum, t)
    ctx.restore()

    /* mallet: leans on the post, whips over to the spot that was hit */
    const k = s.swing < 0 ? 0 : s.swing < 0.075 ? (s.swing / 0.075) ** 2 : max(0, 1 - (s.swing - 0.075) / 0.4) ** 2
    const side = s.swing >= 0 && s.hx < 0 ? -1 : 1
    const rx = side * S * 0.67
    const ry = -S * 0.42
    const mx = rx + (s.hx * R + side * 6 - rx) * k
    const my = ry + (-S * 0.47 + s.hy * R - ry) * k - sin(k * PI) * S * 0.1
    ctx.save()
    ctx.translate(mx, my)
    ctx.rotate(side * (-0.18 - k * 0.75))
    ctx.fillStyle = '#d7a566'
    ctx.beginPath()
    ctx.roundRect(-S * 0.018, 0, S * 0.036, S * 0.46, 3)
    ctx.fill()
    ctx.fillStyle = '#f4efe6'
    ctx.beginPath()
    ctx.roundRect(-S * 0.075, -S * 0.07, S * 0.15, S * 0.13, S * 0.05)
    ctx.fill()
    ctx.fillStyle = 'rgba(60,30,20,.25)'
    ctx.beginPath()
    ctx.roundRect(-S * 0.075, -S * 0.005, S * 0.15, S * 0.065, S * 0.04)
    ctx.fill()
    ctx.fillStyle = stand
    ctx.fillRect(-S * 0.03, S * 0.05, S * 0.06, S * 0.035)
    ctx.restore()
    ctx.restore()

    /* shock waves */
    const cy = ground - S * 0.47
    const far = max(w / 2, h - cy)
    ctx.strokeStyle = wave
    for (let i = s.waves.length - 1; i >= 0; i--) {
      const q = s.waves[i]
      q.r += dt * (reduced ? 1e5 : 430)
      const a = 1 - q.r / far
      if (a <= 0) {
        s.waves.splice(i, 1)
        continue
      }
      ctx.globalAlpha = a * a * 0.75 * q.p
      ctx.lineWidth = 2 + 12 * a * q.p
      ctx.beginPath()
      ctx.arc(cx, cy, q.r, 0, 7)
      ctx.stroke()
    }
    ctx.lineCap = 'round'
    ctx.lineWidth = 2.4
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i]
      p.age += dt * 1.7
      if (p.age >= 1) {
        s.sparks.splice(i, 1)
        continue
      }
      p.vy += 300 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = 1 - p.age
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    if (hit.current) hit.current.style.display = done ? '' : 'none'
    if (reduced) return false
    return s.due || s.swing >= 0 || s.hum > 0 || s.waves.length + s.sparks.length > 0 || abs(goal - s.up) + abs(s.vup) + abs(s.va) + abs(s.a) > 0.01
  }

  /** Hammered bronze: a rim, turned rings and a polished boss, blurred while it hums. */
  const disc = (ctx: CanvasRenderingContext2D, R: number, hum: number, t: number) => {
    ctx.strokeStyle = color
    for (let i = 1; i < 4 && hum; i++) {
      ctx.globalAlpha = min(0.5, hum * 0.5) / i
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(0, 0, R + 3 + i * 4 * hum * (0.6 + 0.4 * sin(t * 60 + i)), 0, 7)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, R, 0, 7)
    ctx.fill()
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.05, 0, 0, R)
    g.addColorStop(0, 'rgba(255,255,255,.75)')
    g.addColorStop(0.35, 'rgba(255,255,255,.12)')
    g.addColorStop(0.75, 'rgba(70,25,0,.18)')
    g.addColorStop(0.86, 'rgba(70,25,0,.5)')
    g.addColorStop(0.9, 'rgba(255,240,200,.45)')
    g.addColorStop(1, 'rgba(60,20,0,.6)')
    ctx.fillStyle = g
    ctx.fill()
    for (const [r, a] of [[0.74, 0.3], [0.6, 0.22], [0.46, 0.22]]) {
      ctx.lineWidth = 1.6
      ctx.strokeStyle = `rgba(70,30,0,${a})`
      ctx.beginPath()
      ctx.arc(0, 0, R * r, 0, 7)
      ctx.stroke()
      ctx.strokeStyle = `rgba(255,255,255,${a})`
      ctx.beginPath()
      ctx.arc(0, 1.6, R * r, 0.3, 2.8)
      ctx.stroke()
    }
    const b = ctx.createRadialGradient(-R * 0.08, -R * 0.1, 1, 0, 0, R * 0.26)
    b.addColorStop(0, 'rgba(255,255,255,.95)')
    b.addColorStop(0.5, 'rgba(255,230,170,.25)')
    b.addColorStop(1, 'rgba(80,35,0,.5)')
    ctx.fillStyle = b
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.26, 0, 7)
    ctx.fill()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.due = done
    wake()
    const el = body.current
    return () => {
      if (el) el.style.transform = ''
    }
  }, [done, enabled])
  useEffect(() => () => void audio.current?.close().then(() => (audio.current = null)), [])

  const R = size * 0.37
  return (
    <AnticHost canvasRef={ref} bleed={[size + HEAD, SIDE, FOOT, SIDE]} className={className} style={style}>
      <div ref={body}>{children}</div>
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label="Strike the gong"
          onPointerDown={(e) => {
            if (e.button) return
            const b = e.currentTarget.getBoundingClientRect()
            strike(((e.clientX - b.left) / b.width - 0.5) * 2, ((e.clientY - b.top) / b.height - 0.5) * 2)
          }}
          onClick={(e) => !e.detail && strike()}
          style={{
            position: 'absolute',
            display: 'none',
            left: '50%',
            top: -size * 0.47 - R,
            width: R * 2,
            height: R * 2,
            marginLeft: -R,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'pointer',
            touchAction: 'manipulation',
          }}
        />
      )}
    </AnticHost>
  )
}
