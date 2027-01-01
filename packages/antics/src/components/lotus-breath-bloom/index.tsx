import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface LotusBreathBloomProps extends AnticProps {
  /** The element the lotus rests on, such as a text area. */
  children: ReactNode
  /** Where along the bottom edge it sits, 0 (left) to 1 (right). Default 0.86. */
  at?: number
  /** Seconds of holding for the flower to open fully (breathe in). Default 4. */
  inhale?: number
  /** Seconds for it to fold again after release (breathe out). Default 6. */
  exhale?: number
  /** Colour of the petal tips. Default lotus pink. */
  petalColor?: string
  /** Colour of the lily pad. */
  padColor?: string
  /** Strength of the soft glow behind the flower, 0 to 1. Default 1. */
  glow?: number
  /** Called with the running count each time the flower opens fully. */
  onBreath?: (count: number) => void
  className?: string
  style?: CSSProperties
}

interface Mote {
  x: number
  y: number
  life: number
}

const SIDE = 34 // canvas reach to each side of the element
const DROP = 36 // and below it
const LEN = 25 // petal length
const MAX_MOTES = 8
const BACK = [0, -0.5, 0.5, -1, 1]
const FRONT = [-0.8, 0.8, -0.3, 0.3]

/**
 * A lotus bud on a lily pad at the bottom edge of whatever you wrap. Press and
 * hold to open it slowly, let go and it folds again: a quiet breathing toy.
 */
export function LotusBreathBloom({
  children,
  at = 0.86,
  inhale = 4,
  exhale = 6,
  petalColor = '#ec5f9c',
  padColor = '#3f8f5f',
  glow = 1,
  onBreath,
  className,
  style,
  ...schedule
}: LotusBreathBloomProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    open: 0.7, // starts part open and folds, so it is seen moving once
    hold: false,
    press: false,
    full: false,
    count: 0,
    ring: 1, // ripple progress, 1 = none
    motes: [] as Mote[],
    spawn: 0,
    halo: null as CanvasGradient | null,
    tint: null as CanvasGradient | null,
    tintOf: '',
    fx: -1e4,
    fy: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const span = w - SIDE * 2
    if (span <= 0) return false
    const fx = (s.fx = SIDE + clamp(span * at, Math.min(30, span / 2), Math.max(span - 30, span / 2)))
    const fy = (s.fy = h - DROP - 2)
    ctx.clearRect(0, 0, w, h)

    const press = s.press
    s.press = false
    if (reduced) {
      // no slow motion: a press simply opens or closes it
      if (press) s.open = s.open > 0.5 ? 0 : 1
      else if (s.open !== 1) s.open = 0
    } else {
      if (press) s.hold = true
      if (!pointer.down) s.hold = false
      s.open = clamp(s.open + (s.hold ? dt / inhale : -dt / exhale), 0, 1)
      s.ring = Math.min(1, s.ring + dt * 0.45)
    }
    if (s.open >= 1 && !s.full) {
      s.full = true
      if (!reduced) s.ring = 0
      onBreath?.(++s.count)
    }
    if (s.open < 0.5) s.full = false
    const o = s.open
    const e = o * o * (3 - 2 * o)

    if (!s.halo) {
      s.halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      s.halo.addColorStop(0, 'rgba(255,170,205,.6)')
      s.halo.addColorStop(0.5, 'rgba(255,170,205,.16)')
      s.halo.addColorStop(1, 'rgba(255,170,205,0)')
    }
    if (!s.tint || s.tintOf !== petalColor) {
      // pale at the base, coloured at the tip; reused for every petal
      s.tintOf = petalColor
      s.tint = ctx.createLinearGradient(0, 0, 0, -LEN)
      s.tint.addColorStop(0, '#fff3f7')
      s.tint.addColorStop(1, petalColor)
    }

    ctx.save()
    ctx.translate(fx, fy)

    if (glow > 0) {
      const r = 24 + e * 16
      ctx.globalAlpha = clamp(glow * (0.3 + 0.7 * e), 0, 1)
      ctx.fillStyle = s.halo
      ctx.translate(0, -11)
      ctx.scale(r, r)
      ctx.beginPath()
      ctx.arc(0, 0, 1, 0, TAU)
      ctx.fill()
      ctx.scale(1 / r, 1 / r)
      ctx.translate(0, 11)
      ctx.globalAlpha = 1
    }

    /* ripple from a full bloom, then the pad */
    if (s.ring < 1) {
      ctx.globalAlpha = (1 - s.ring) * 0.6
      ctx.strokeStyle = petalColor
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.ellipse(0, 4, 26 + s.ring * 30, 6.5 + s.ring * 8, 0, 0, TAU)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = padColor
    ctx.strokeStyle = 'rgba(0,0,0,.28)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(0, 4, 26, 6.5, 0, 0, TAU)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.2)'
    ctx.beginPath()
    for (let j = -2; j <= 2; j++) {
      ctx.moveTo(0, 4)
      ctx.lineTo(j * 11, 4 + (2 - Math.abs(j)) * 2.6 + 0.8)
    }
    ctx.stroke()

    /* back petals fan out, the seed pod shows, front petals drop toward you */
    ctx.fillStyle = s.tint
    ctx.strokeStyle = 'rgba(165,35,95,.5)'
    ctx.lineWidth = 0.8
    const fan = lerp(0.13, 1.25, e)
    for (let j = 0; j < 5; j++) petal(ctx, BACK[j] * fan, LEN - Math.abs(BACK[j]) * 2, 12.5)
    if (e > 0.2) {
      ctx.fillStyle = '#f3c13f'
      ctx.beginPath()
      ctx.ellipse(0, -10, 7.5 * e, 3.6 * e, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#b9841c'
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath()
        ctx.arc(j * 3.4 * e, -10.3, 0.8 * e, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = s.tint
    }
    const drop = lerp(0.11, 1.7, e)
    const short = LEN * lerp(0.9, 0.44, e)
    for (let j = 0; j < 4; j++) petal(ctx, FRONT[j] * drop, short, lerp(11.5, 9, e))
    ctx.restore()
    if (reduced) return false

    /* golden motes rise while it is held fully open */
    s.spawn += s.hold && o >= 1 ? dt * 5 : 0
    if (s.spawn > 1) {
      s.spawn = 0
      if (s.motes.length < MAX_MOTES) s.motes.push({ x: fx + rand(-16, 16), y: fy - rand(8, 22), life: 1 })
    }
    ctx.fillStyle = '#ffd76a'
    for (let i = s.motes.length - 1; i >= 0; i--) {
      const m = s.motes[i]
      m.life -= dt * 0.8
      if (m.life <= 0) {
        s.motes[i] = s.motes[s.motes.length - 1]
        s.motes.pop()
        continue
      }
      m.y -= 20 * dt
      m.x += Math.sin(m.life * 8 + m.y) * 6 * dt
      ctx.globalAlpha = Math.min(1, m.life * 2)
      ctx.beginPath()
      ctx.arc(m.x, m.y, 1.4, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    return o > 0 || s.hold || s.ring < 1 || s.motes.length > 0
  }

  const { ref } = useAnticCanvas(draw, enabled)

  // A press on the flower should not move focus, select text or scroll.
  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const c = ref.current
      const p = 'touches' in e ? e.touches[0] : e
      if (!c || !p) return
      const r = c.getBoundingClientRect()
      if (Math.hypot(p.clientX - r.left - s.fx, p.clientY - r.top - s.fy + 12) < 30) {
        e.preventDefault()
        s.press = true
      }
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[0, SIDE, DROP, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** One petal with its base at the origin, leaning `angle` from upright. */
function petal(ctx: CanvasRenderingContext2D, angle: number, len: number, wid: number) {
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(wid, -len * 0.5, 0, -len)
  ctx.quadraticCurveTo(-wid, -len * 0.5, 0, 0)
  ctx.fill()
  ctx.stroke()
  ctx.rotate(-angle)
}
