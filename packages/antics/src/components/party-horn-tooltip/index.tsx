import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PartyHornTooltipProps extends AnticProps {
  /** The control the tooltip belongs to. */
  children: ReactNode
  /** What the tooltip says. */
  text: string
  /** Side it unrolls to. It changes side by itself when there is no room. Default "right". */
  side?: 'right' | 'left'
  /** Stripe colours, used in turn. */
  colors?: string[]
  /** Colour of the band the words are printed on. Default cream. */
  labelColor?: string
  /** Thickness of the tube in px. Default 34. */
  thickness?: number
  /** Bits of confetti blown out on a click. Default 22. */
  confetti?: number
  /** A honk when it is poked or clicked. Default false. */
  sound?: boolean
  /** Called on each toot. */
  onToot?: () => void
  className?: string
  style?: CSSProperties
}

const { sin, cos, max, min, abs, exp, sqrt, PI, ceil, hypot } = Math
const PAD = 74
const STEP = 5 // px between points along the tube
const COLORS = ['#ff4d8d', '#ffd23f', '#2ec4b6']
const FONT = '700 13.5px system-ui,sans-serif'

/**
 * A tooltip that is a party blower. Point at the control and the striped
 * paper tube shoots out with the words on it; leave and it curls back up.
 * Click for a proper toot with confetti, or poke the tube and it bends.
 */
export function PartyHornTooltip({
  children,
  text,
  side = 'right',
  colors = COLORS,
  labelColor = '#fff6e0',
  thickness = 34,
  confetti = 22,
  sound = false,
  onToot,
  className,
  style,
  ...schedule
}: PartyHornTooltipProps) {
  const enabled = useEnabled(schedule)
  const id = useId()
  const host = useRef<HTMLDivElement | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const [on, setOn] = useState(false)
  /** Which way, and how much room there is for the canvas on either side. */
  const [room, setRoom] = useState({ dir: 1, left: 0, right: 0 })
  const s = useRef({
    out: 0,
    dout: 0,
    bend: 0,
    dbend: 0,
    blow: 0,
    /** Points along the tube. */
    x: new Float32Array(140),
    y: new Float32Array(140),
    n: 0,
    lx: -1e4,
    ly: 0,
    poked: false,
    /** The mouse has left the control. */
    left: false,
    bits: [] as { x: number; y: number; vx: number; vy: number; a: number; color: string }[],
  }).current

  const honk = (hz: number, long: number) => {
    if (!sound) return
    const a = (audio.current ??= new AudioContext())
    const o = a.createOscillator()
    const f = a.createBiquadFilter()
    const g = a.createGain()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(hz * 0.8, a.currentTime)
    o.frequency.linearRampToValueAtTime(hz, a.currentTime + 0.05)
    f.frequency.value = 1500
    g.gain.setValueAtTime(0.05, a.currentTime)
    g.gain.exponentialRampToValueAtTime(1e-4, a.currentTime + long)
    o.connect(f).connect(g).connect(a.destination)
    o.start()
    o.stop(a.currentTime + long)
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const { dir } = room
    ctx.font = FONT
    const words = ctx.measureText(text).width
    // the tube starts at the edge of the control
    const x0 = dir > 0 ? w - room.right + 4 : room.left - 4
    const y0 = h / 2
    const free = (dir > 0 ? w - x0 : x0) - 40
    const L = min(words + 66, 640)
    const fit = min(1, free / L) // on a tight page everything shrinks to fit

    if (reduced) {
      s.out = on ? 1 : 0
      s.bend = 0
    } else {
      s.dout += (((on ? 1 : 0) - s.out) * (on ? 190 : 120) - s.dout * (on ? 15 : 19)) * dt
      s.out = clamp(s.out + s.dout * dt, 0, 1.06)
      s.dbend += (-s.bend * 230 - s.dbend * 8) * dt
      s.bend = clamp(s.bend + s.dbend * dt, -1.3, 1.3)
      s.blow = max(0, s.blow - dt * 1.7)
    }

    // the part that is out is nearly straight; the rest is coiled on its end
    const n = min(139, ceil(L / STEP))
    const out = clamp(s.out, 0, 1) * L
    const coil = sqrt(((L - out) * 5.5) / PI) + 4
    let a = 0
    let x = 0
    let y = 0
    for (let i = 0; i <= n; i++) {
      s.x[i] = x
      s.y[i] = y
      const d = i * STEP
      if (d < out) a += (s.bend * STEP) / L + (0.16 * STEP) / L + sin(d * 0.05 - t * 40) * 0.05 * s.blow
      else a -= STEP / max(3.4, coil * (1 - (d - out) / (L - out + 1)))
      x += cos(a) * STEP
      y += sin(a) * STEP
    }
    s.n = n

    // poke it
    const px = ((pointer.x - x0) * dir) / fit
    const py = (pointer.y - y0) / fit
    let near = false
    if (s.out > 0.7 && s.lx > -1e3) {
      for (let k = 1; k <= 4; k++) {
        const qx = lerp(s.lx, px, k / 4)
        const qy = lerp(s.ly, py, k / 4)
        for (let i = 0; i < n; i += 2) near = near || hypot(s.x[i] - qx, s.y[i] - qy) < thickness * 0.62
      }
      if (near && !s.poked && abs(pointer.vy) + abs(pointer.vx) > 60) {
        s.dbend += clamp(pointer.vy * 0.02, -12, 12) || 5
        honk(rand(330, 420), 0.16)
      }
    }
    s.poked = near
    // the tube counts as part of the control: it stays out while you are on it
    if (s.left && !near) {
      s.left = false
      setOn(false)
    }
    s.lx = px
    s.ly = py

    /* ---- paint ---- */
    ctx.clearRect(0, 0, w, h)
    if (s.out > 0.004 || on) {
      ctx.save()
      ctx.translate(x0, y0)
      ctx.scale(dir * fit, fit)
      const from = (L - words) / 2 + 4
      // fringe flutters at the tip
      const ex = s.x[n]
      const ey = s.y[n]
      if (s.out > 0.75) {
        ctx.lineWidth = 2.4
        ctx.lineCap = 'round'
        for (let i = -4; i <= 4; i++) {
          ctx.strokeStyle = colors[(i + 40) % colors.length] ?? COLORS[0]
          const k = a + i * 0.17 + sin(t * 30 + i * 2) * 0.16 * (s.blow + abs(s.dout) * 0.1)
          ctx.beginPath()
          ctx.moveTo(ex, ey)
          ctx.quadraticCurveTo(ex + cos(k) * 12, ey + sin(k) * 12, ex + cos(k + i * 0.06) * 24, ey + sin(k + i * 0.06) * 24)
          ctx.stroke()
        }
      }
      const half = (i: number) => {
        const d = i * STEP
        // flat paper in the coil, a fat tube where the air is
        const air = clamp((out - d) / 16, 0, 1)
        return lerp(3.4, (thickness / 2) * min(1, 0.55 + d / 34), air)
      }
      for (let i = n - 1; i >= 0; i--) {
        const d = i * STEP
        const label = d > from - 8 && d < from + words + 4
        const j = i + 1
        const a0 = Math.atan2(s.y[j] - s.y[i], s.x[j] - s.x[i])
        const nx = -sin(a0)
        const ny = cos(a0)
        const h0 = half(i)
        const h1 = half(j)
        const quad = (lo: number, hi: number) => {
          ctx.beginPath()
          ctx.moveTo(s.x[i] + nx * h0 * lo, s.y[i] + ny * h0 * lo)
          ctx.lineTo(s.x[j] + nx * h1 * lo + cos(a0), s.y[j] + ny * h1 * lo + sin(a0))
          ctx.lineTo(s.x[j] + nx * h1 * hi + cos(a0), s.y[j] + ny * h1 * hi + sin(a0))
          ctx.lineTo(s.x[i] + nx * h0 * hi, s.y[i] + ny * h0 * hi)
          ctx.fill()
        }
        ctx.fillStyle = colors[((d / 10) | 0) % colors.length] ?? COLORS[0]
        quad(-1, 1)
        if (label) {
          ctx.fillStyle = labelColor
          quad(-0.7, 0.7)
        }
        ctx.fillStyle = 'rgba(255,255,255,.32)'
        quad(-0.85, -0.5)
        ctx.fillStyle = 'rgba(40,0,40,.13)'
        quad(0.3, 1)
        quad(0.66, 1)
      }
      // the words, letter by letter along the tube
      ctx.fillStyle = '#2c1a33'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.font = FONT
      let at = dir > 0 ? from : from + words
      for (const c of text) {
        const cw = ctx.measureText(c).width
        const mid = at + (cw / 2) * dir
        at += cw * dir
        const i = clamp(Math.round(mid / STEP), 0, n - 1)
        if (mid > out - 8) continue
        const f = mid / STEP - i
        ctx.save()
        ctx.translate(s.x[i] + (s.x[i + 1] - s.x[i]) * f, s.y[i] + (s.y[i + 1] - s.y[i]) * f + 0.5)
        ctx.rotate(Math.atan2(s.y[i + 1] - s.y[i], s.x[i + 1] - s.x[i]))
        ctx.scale(dir, 1)
        ctx.fillText(c, 0, 0)
        ctx.restore()
      }
      // plastic mouthpiece
      ctx.fillStyle = '#f7f3ff'
      ctx.beginPath()
      ctx.roundRect(-9, -5, 13, 10, 3)
      ctx.roundRect(1, -9, 12, 18, 4)
      ctx.fill()
      ctx.fillStyle = 'rgba(60,30,90,.25)'
      ctx.fillRect(-7, 1, 18, 4)
      ctx.restore()
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.vx *= exp(-2.2 * dt)
      b.vy = b.vy * exp(-2.2 * dt) + 420 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += 9 * dt
      const fade = clamp((h - b.y) / 30, 0, 1)
      if (!fade) {
        s.bits.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a * 0.4)
      ctx.scale(1, cos(b.a))
      ctx.fillStyle = b.color
      ctx.fillRect(-4, -2.5, 8, 5)
      ctx.restore()
    }
    if (reduced) return false
    return s.bits.length > 0 || s.blow > 0 || abs(s.dout) > 0.01 || abs(s.out - (on ? 1 : 0)) > 0.004 || abs(s.bend) + abs(s.dbend) > 0.01
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const show = () => {
    const el = host.current
    if (el) {
      const r = el.getBoundingClientRect()
      const wide = document.documentElement.clientWidth
      const right = min(wide - r.right - 4, 700)
      const left = min(r.left - 4, 700)
      const need = text.length * 8 + 130
      const dir = side === 'right' ? (right < need && left > right ? -1 : 1) : left < need && right > left ? 1 : -1
      // the canvas reaches only where there is page, so it never makes it scroll
      setRoom({ dir, left: dir < 0 ? max(0, left) : min(20, left), right: dir > 0 ? max(0, right) : min(20, right) })
    }
    s.left = false
    setOn(true)
  }
  const toot = () => {
    show()
    s.blow = 1
    s.dbend += rand(-5, -2)
    s.dout = max(s.dout, 3)
    honk(392, 0.6)
    onToot?.()
    const canvas = ref.current
    if (!canvas || !s.n || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { dir } = room
    const x0 = dir > 0 ? canvas.clientWidth - room.right + 4 : room.left - 4
    for (let i = 0; i < confetti; i++) {
      s.bits.push({ x: clamp(x0 + dir * s.x[s.n], 0, canvas.clientWidth), y: canvas.clientHeight / 2 + s.y[s.n], vx: dir * rand(40, 420), vy: rand(-260, 40), a: rand(0, TAU), color: colors[i % colors.length] ?? COLORS[0] })
    }
    s.bits = s.bits.slice(-80)
    wake()
  }

  useEffect(() => {
    if (!on) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOn(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [on])
  useEffect(
    () => () => {
      audio.current?.close()
      audio.current = null
    },
    [],
  )

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[PAD, room.right, PAD, room.left]} className={className} style={{ display: 'inline-block', ...style }}>
      <span
        style={{ display: 'contents' }}
        onPointerEnter={show}
        onPointerLeave={(e) => {
          s.left = e.pointerType === 'mouse'
          wake()
        }}
        onFocus={show}
        onBlur={() => setOn(false)}
        onClick={enabled ? toot : undefined}
      >
        {isValidElement(children) ? cloneElement(children as ReactElement<{ 'aria-describedby'?: string }>, { 'aria-describedby': id }) : children}
      </span>
      <span role="tooltip" id={id} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
        {text}
      </span>
    </AnticHost>
  )
}
