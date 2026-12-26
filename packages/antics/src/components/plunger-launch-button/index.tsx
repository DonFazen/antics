import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface PlungerLaunchButtonProps extends AnticProps {
  /** Your real button. It keeps its own click, focus and keyboard behaviour. */
  children: ReactNode
  /** Fired on release, with how far it was pulled, 0 to 1. The button's own click fires too. */
  onLaunch?: (power: number) => void
  /** Colour of the ball. */
  ballColor?: string
  /** Colour of the spring. */
  springColor?: string
  /** Colour of the base. */
  baseColor?: string
  /** Length of the spring in px: how far there is to pull. Default 74. */
  spring?: number
  /** How high a full pull sends the ball, in px. Default 170. */
  reach?: number
  /** Radius of the ball in px. Default 14. */
  ballSize?: number
  className?: string
  style?: CSSProperties
}

const GRAVITY = 1900
const FOOT = 14 // height of the base plate

/**
 * A button standing on a big coil spring, with a ball resting on top. Pull it
 * down like a pinball plunger and let go: it snaps up, fires your action and
 * sends the ball flying. The further you pull, the higher it goes. An
 * ordinary click or key press gives it a small kick and works at once.
 */
export function PlungerLaunchButton({
  children,
  onLaunch,
  ballColor = '#ff4d5e',
  springColor = '#cfd8e8',
  baseColor = '#5b6478',
  spring = 74,
  reach = 170,
  ballSize = 14,
  className,
  style,
  ...schedule
}: PlungerLaunchButtonProps) {
  const enabled = useEnabled(schedule)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const top = useRef<HTMLDivElement | null>(null)
  const s = useRef({ d: 0, v: 0, held: false, pull: 0, kick: 0, by: 0, bv: 0, air: false, spin: 0, puff: 0, hit: 0 }).current
  const fire = useRef(onLaunch)
  fire.current = onLaunch
  const up = Math.round(reach + ballSize * 2 + 16)
  const side = 34

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const cap = top.current?.offsetHeight ?? 44
    const max = spring * 0.78
    const mid = w / 2
    if (reduced) {
      s.d = s.held ? Math.min(max, s.pull) : 0
      s.v = s.by = s.bv = s.kick = 0
      s.air = false
    } else {
      const n = 6
      const q = dt / n
      for (let k = 0; k < n; k++) {
        if (s.held) {
          const was = s.d
          s.d += (Math.min(max, s.pull) - s.d) * (1 - Math.exp(-q * 45))
          s.v = (s.d - was) / Math.max(q, 1e-4)
        } else {
          s.v += (-s.d * 1500 - s.v * 15) * q
          s.d += s.v * q
          if (s.d > max) {
            s.d = max
            s.v *= -0.3
          }
          if (s.kick && s.d <= 0) {
            // the snap: the button stops against its spring, the ball does not
            s.bv = -Math.sqrt(2 * GRAVITY * reach * s.kick)
            s.by = 0
            s.air = true
            s.puff = s.kick
            s.kick = 0
          }
        }
        if (s.air) {
          s.bv += GRAVITY * q
          s.by += s.bv * q
          s.spin += q * 5
          if (s.bv < 0) s.by = Math.min(s.by, s.d)
          else if (s.by >= s.d) {
            // lands on the button and drives it down
            const hit = s.bv - s.v
            s.by = s.d
            s.v += hit * 0.32
            s.bv = s.v - hit * 0.42
            s.hit = Math.min(1, hit / 500)
            if (hit < 55) s.air = false
          }
        } else s.by = s.d
      }
    }
    s.puff = Math.max(0, s.puff - dt * 3.2)
    s.hit = Math.max(0, s.hit - dt * 7)
    const still = !s.held && !s.air && Math.abs(s.d) < 0.15 && Math.abs(s.v) < 4
    if (still) s.d = s.v = s.by = 0
    if (top.current) top.current.style.transform = s.d ? `translateY(${s.d.toFixed(2)}px)` : ''

    /* base plate */
    const foot = h - FOOT - 2
    let g = ctx.createLinearGradient(0, foot, 0, foot + FOOT)
    g.addColorStop(0, `color-mix(in srgb,${baseColor},#fff 45%)`)
    g.addColorStop(0.35, baseColor)
    g.addColorStop(1, `color-mix(in srgb,${baseColor},#000 50%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.roundRect(mid - 46, foot, 92, FOOT, 5)
    ctx.fill()

    /* the coil: far halves first, then the near ones over them */
    const y0 = up + cap + s.d
    const long = foot - y0
    const coils = 5
    const pitch = long / coils
    const R = 23
    const wire = clamp(pitch * 0.55, 4, 7)
    ctx.lineCap = 'round'
    // guide rod
    ctx.fillStyle = `color-mix(in srgb,${baseColor},#000 35%)`
    ctx.fillRect(mid - 4, y0, 8, long)
    for (const near of [false, true]) {
      for (let i = 0; i < coils; i++) {
        const y = y0 + pitch * (i + (near ? 0 : 0.5))
        const line = (width: number, color: string, off: number) => {
          ctx.strokeStyle = color
          ctx.lineWidth = width
          ctx.beginPath()
          ctx.moveTo(near ? mid - R : mid + R, y + off)
          ctx.bezierCurveTo(near ? mid - R * 0.5 : mid + R * 0.5, y + off + pitch * (near ? 0.42 : 0.08), near ? mid + R * 0.5 : mid - R * 0.5, y + off + pitch * (near ? 0.58 : 0.34), near ? mid + R : mid - R, y + off + pitch * 0.5)
          ctx.stroke()
        }
        line(wire + 1.6, 'rgba(0,0,0,.55)', 0.6)
        line(wire, near ? springColor : `color-mix(in srgb,${springColor},#000 48%)`, 0)
        if (near) line(wire * 0.3, 'rgba(255,255,255,.85)', -wire * 0.2)
      }
    }

    /* ball: sits on the button, squashes on landing */
    const by = up + s.by - ballSize
    const sq = 1 - s.hit * 0.24
    const fast = clamp(Math.abs(s.bv) / 1500, 0, 1) * (s.air ? 1 : 0)
    if (fast > 0.15) {
      g = ctx.createLinearGradient(0, by, 0, by - Math.sign(s.bv) * 80 * fast)
      g.addColorStop(0, `color-mix(in srgb,${ballColor},transparent 45%)`)
      g.addColorStop(1, `color-mix(in srgb,${ballColor},transparent)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(mid - ballSize * 0.9, by)
      ctx.lineTo(mid + ballSize * 0.9, by)
      ctx.lineTo(mid, by - Math.sign(s.bv) * 80 * fast)
      ctx.fill()
    }
    ctx.save()
    ctx.translate(mid, by + ballSize * (1 - sq))
    ctx.scale(2 - sq - fast * 0.08, sq + fast * 0.1)
    g = ctx.createRadialGradient(-ballSize * 0.35, -ballSize * 0.4, 0, 0, 0, ballSize)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.25, `color-mix(in srgb,${ballColor},#fff 35%)`)
    g.addColorStop(0.65, ballColor)
    g.addColorStop(1, `color-mix(in srgb,${ballColor},#000 45%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, ballSize, 0, TAU)
    ctx.fill()
    ctx.restore()

    /* speed lines at the snap */
    if (s.puff > 0) {
      const bw = (top.current?.offsetWidth ?? 120) / 2
      ctx.strokeStyle = `color-mix(in srgb,${ballColor},#fff 40%)`
      ctx.globalAlpha = Math.min(1, s.puff * 1.6)
      ctx.lineWidth = 3
      ctx.beginPath()
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = mid + dir * (bw * 0.55 + i * 13)
          const y = up - 9 - (1 - s.puff) * 16 + i * 5
          ctx.moveTo(x, y)
          ctx.lineTo(x + dir * (5 + i * 3), y - 11 * s.puff - 3)
        }
      }
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    return !reduced && (!still || s.puff > 0 || s.hit > 0 || s.kick > 0)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = top.current
    if (!el || !enabled) return
    let from = 0
    let far = false
    let eat = false
    let timer = 0
    const max = () => spring * 0.78
    const go = (power: number) => {
      s.held = false
      s.kick = clamp(power, 0.12, 1)
      if (s.d < 6) s.d = 6 // even a tap has some spring in it
      fire.current?.(clamp(power, 0, 1))
      wake()
    }
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest(':disabled')) return
      from = e.clientY
      far = false
      s.held = true
      s.pull = 12
      wake()
    }
    const move = (e: PointerEvent) => {
      if (!s.held) return
      const d = e.clientY - from
      if (d > 5) far = true
      // follows the hand, a little stiffer towards the end
      s.pull = clamp(12 + d, 4, max())
      wake()
    }
    const release = (e: PointerEvent) => {
      if (!s.held) return
      const inside = el.contains(document.elementFromPoint(e.clientX, e.clientY))
      if (e.type === 'pointercancel' || (!far && !inside)) {
        s.held = false
        return wake()
      }
      go(far ? s.pull / max() : 0.2)
      if (far) {
        // one launch is one click, even when the hand has slid off the button
        ;(el.querySelector<HTMLElement>('button,a,[role=button]') ?? (el.firstElementChild as HTMLElement | null))?.click()
        eat = true
        timer = window.setTimeout(() => (eat = false), 0)
      }
    }
    const click = (e: MouseEvent) => {
      if (eat && e.isTrusted) {
        e.preventDefault()
        e.stopPropagation()
      } else if (e.isTrusted && !e.detail) go(0.35) // the keyboard
      eat = false
    }
    const still = (e: Event) => e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('click', click, true)
    el.addEventListener('dragstart', still)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('click', click, true)
      el.removeEventListener('dragstart', still)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      Object.assign(s, { d: 0, v: 0, held: false, kick: 0, by: 0, bv: 0, air: false, puff: 0, hit: 0 })
      el.style.transform = ''
    }
  }, [enabled, spring])

  return (
    <AnticHost
      canvasRef={ref}
      hostRef={hostRef}
      bleed={[up, side, 2, side]}
      className={className}
      style={{ display: 'inline-block', paddingBottom: enabled ? spring + FOOT : 0, ...style }}
    >
      <div ref={top} style={{ position: 'relative', zIndex: 2, touchAction: enabled ? 'none' : undefined, userSelect: 'none', WebkitUserSelect: 'none' }}>
        {children}
      </div>
    </AnticHost>
  )
}
