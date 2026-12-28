import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, pick, prefersReducedMotion, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface BallDropCountdownProps extends AnticProps {
  /** The card, header or button the pole stands on. */
  children?: ReactNode
  /** The moment the ball lands. Default: the next local new year. */
  target?: Date | string | number
  /** How long the drop takes, in seconds. Default 10. */
  seconds?: number
  /** Height of the pole in px. Default 210. */
  height?: number
  /** Colour of the ball and the lit year. */
  color?: string
  /** Spark colours. */
  colors?: string[]
  /** What lights up at the bottom. Default: the year of `target`. */
  text?: string
  /** Called every time the ball lands. */
  onLand?: () => void
  className?: string
  style?: CSSProperties
}

const R = 22
const COLORS = ['#ffd76a', '#ff6b8b', '#6bd6ff', '#b79cff']

/** The coming 1 January, or today's if it is already that day. */
function newYear() {
  const d = new Date()
  return new Date(d.getFullYear() + (d.getMonth() || d.getDate() > 1 ? 1 : 0), 0, 1)
}

/** A date with no time means midnight where the visitor is. `new Date('2027-01-01')` would be midnight in UTC. */
const goalOf = (target?: Date | string | number) =>
  target === undefined ? newYear() : new Date(typeof target === 'string' && /^\d{4}-\d\d-\d\d$/.test(target) ? target + 'T00:00' : target)

function clock(left: number) {
  const n = Math.ceil(left)
  const two = (v: number) => String(Math.floor(v)).padStart(2, '0')
  const days = Math.floor(n / 86400)
  return `${days ? `${days}d ` : ''}${two((n / 3600) % 24)}:${two((n / 60) % 60)}:${two(n % 60)}`
}

/**
 * A pole with a crystal ball stands on your element. The ball comes down by
 * itself in the last seconds before the moment, and can be dragged or clicked
 * for a rehearsal any time before that.
 */
export function BallDropCountdown({
  children,
  target,
  seconds = 10,
  height = 210,
  color = '#ffd76a',
  colors = COLORS,
  text,
  onLand,
  className,
  style,
  ...schedule
}: BallDropCountdownProps) {
  const enabled = useEnabled(schedule)
  const btn = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    mode: 'wait' as 'wait' | 'drag' | 'lift' | 'drop' | 'lit',
    p: 0, // 0 at the top of the pole, 1 landed
    glow: 0,
    year: 0, // the one that is lit: it stays, even when the next countdown begins
    from: 0,
    moved: false,
    sparks: [] as { x: number; y: number; vx: number; vy: number; age: number; life: number; c: string }[],
  }).current

  const run = height - R * 2 - 8
  const land = (w: number, reduced: boolean) => {
    s.mode = 'lit'
    s.year = goalOf(target).getFullYear()
    s.p = 1
    if (!reduced) {
      for (let i = 0; i < 70; i++) {
        const a = rand(-Math.PI, 0)
        const v = rand(80, 330)
        s.sparks.push({ x: w / 2, y: height - R, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rand(0.7, 1.7), c: pick(colors) })
      }
      s.sparks.splice(0, s.sparks.length - 140)
    }
    onLand?.()
  }

  const draw = ({ ctx, canvas, w, h, dt, t, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const goal = goalOf(target)
    const left = (goal.getTime() - Date.now()) / 1000
    const ink = getComputedStyle(canvas).color
    // the real thing always wins over a finished rehearsal
    if (s.mode === 'lit' && left > 0 && left <= seconds) s.mode = 'wait'
    if (s.mode === 'wait') {
      s.p = reduced ? 0 : clamp(1 - left / seconds, 0, 1)
      if (left <= 0) land(w, reduced)
    } else if (s.mode === 'lift') {
      s.p -= dt / 0.45
      if (s.p <= 0) s.mode = 'drop'
    } else if (s.mode === 'drop') {
      s.p += dt / seconds
      if (s.p >= 1) land(w, reduced)
    }
    s.p = clamp(s.p, 0, 1)
    const lit = s.mode === 'lit'
    s.glow = reduced ? +lit : clamp(s.glow + (lit ? dt * 5 : -dt * 4), 0, 1)

    const cx = w / 2
    const y = 6 + R + s.p * run

    // pole and foot
    ctx.fillStyle = '#8d96a8'
    ctx.fillRect(cx - 2, 3, 4, height - 3)
    ctx.fillStyle = 'rgba(255,255,255,.35)'
    ctx.fillRect(cx - 1, 3, 1, height - 3)
    ctx.fillStyle = '#8d96a8'
    ctx.fillRect(cx - 14, height - 4, 28, 4)
    ctx.beginPath()
    ctx.arc(cx, 4, 4, 0, TAU)
    ctx.fill()

    // the year, half on each side of the pole
    const word = text ?? String(lit ? s.year : goal.getFullYear())
    const half = Math.ceil(word.length / 2)
    ctx.font = '800 38px system-ui, sans-serif'
    ctx.textBaseline = 'alphabetic'
    const sign = (part: string, x: number, align: CanvasTextAlign) => {
      ctx.textAlign = align
      ctx.globalAlpha = 0.2 * (1 - s.glow)
      ctx.fillStyle = ink
      ctx.fillText(part, x, height - 8)
      if (s.glow) {
        ctx.globalAlpha = s.glow
        ctx.fillStyle = ctx.shadowColor = color
        ctx.shadowBlur = 18
        ctx.fillText(part, x, height - 8)
        ctx.shadowBlur = 0
      }
      ctx.globalAlpha = 1
    }
    sign(word.slice(0, half), cx - R - 10, 'right')
    sign(word.slice(half), cx + R + 10, 'left')

    drawBall(ctx, cx, y, color, reduced ? 0 : t, Math.max(s.glow, s.mode === 'drop' || s.p > 0 ? 0.5 : 0))

    // the count, riding next to the ball until it meets the year
    if (!lit) {
      const big = s.mode !== 'wait' || left <= seconds
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = ink
      ctx.font = big ? '800 32px system-ui, sans-serif' : '600 15px ui-monospace, monospace'
      ctx.fillText(big ? String(Math.max(1, Math.ceil((1 - s.p) * seconds))) : clock(left), cx + R + 12, Math.min(y, height - 62))
    }

    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const k = s.sparks[i]
      k.age += dt
      if (k.age > k.life) {
        s.sparks.splice(i, 1)
        continue
      }
      k.vx *= Math.exp(-1.4 * dt)
      k.vy += 260 * dt
      k.x += k.vx * dt
      k.y += k.vy * dt
      ctx.globalAlpha = 1 - k.age / k.life
      ctx.strokeStyle = k.c
      ctx.lineWidth = 2.2
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(k.x, k.y)
      ctx.lineTo(k.x - k.vx * 0.05, k.y - k.vy * 0.05)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    if (btn.current) btn.current.style.transform = `translate(-50%,${y - R}px)`
    if (reduced) return false
    return s.mode === 'lift' || s.mode === 'drop' || s.sparks.length > 0 || (s.glow > 0 && s.glow < 1) || (s.mode === 'wait' && left <= seconds + 1)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // between frames the clock only needs one redraw a second
  const tick = useRef(wake)
  tick.current = wake
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => tick.current(), 1000)
    return () => clearInterval(id)
  }, [enabled])

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return
    s.moved = false
    if (prefersReducedMotion()) return
    e.currentTarget.setPointerCapture(e.pointerId)
    s.from = e.clientY - s.p * run
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const p = (e.clientY - s.from) / run
    if (!s.moved && Math.abs(p - s.p) * run < 4) return
    s.moved = true
    s.mode = 'drag'
    s.p = clamp(p, 0, 0.98)
    wake()
  }
  const up = () => {
    if (s.mode === 'drag') s.mode = 'drop'
    wake()
  }
  const click = () => {
    if (s.moved) {
      s.moved = false
      return
    }
    if (prefersReducedMotion()) {
      if (s.mode === 'lit') s.mode = 'wait'
      else land(0, true)
    } else s.mode = s.p < 0.02 ? 'drop' : 'lift'
    wake()
  }

  return (
    <AnticHost canvasRef={ref} bleed={[height, 0, 0, 0]} className={className} style={{ minWidth: 230, ...style }}>
      {children}
      {enabled && (
        <button
          ref={btn}
          type="button"
          aria-label="Rehearse the ball drop"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={click}
          style={{
            position: 'absolute',
            left: '50%',
            top: -height,
            width: R * 2,
            height: R * 2,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'grab',
            touchAction: 'none',
          }}
        />
      )}
    </AnticHost>
  )
}

/** A ball of triangular crystal panels. `t` moves the twinkle, `lit` brightens it. */
function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, t: number, lit: number) {
  ctx.save()
  if (lit) {
    ctx.shadowColor = color
    ctx.shadowBlur = 26 * lit
  }
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, R, 0, TAU)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.clip()
  const S = 11
  for (let row = -2; row < 2; row++) {
    for (let col = -5; col < 5; col++) {
      const up = (row + col) & 1
      const px = x + (col * S) / 1.75
      const py = y + row * S
      const k = Math.sin(row * 12.9 + col * 78.2 + t * 3)
      ctx.fillStyle = k > 0 ? `rgba(255,255,255,${k * (0.5 + 0.35 * lit)})` : `rgba(60,30,90,${-k * 0.34})`
      ctx.beginPath()
      ctx.moveTo(px, py + (up ? S : 0))
      ctx.lineTo(px + S / 1.75, py + (up ? 0 : S))
      ctx.lineTo(px + (2 * S) / 1.75, py + (up ? S : 0))
      ctx.fill()
    }
  }
  const g = ctx.createRadialGradient(x - 8, y - 9, 2, x, y, R)
  g.addColorStop(0, 'rgba(255,255,255,.75)')
  g.addColorStop(0.4, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(20,10,50,.42)')
  ctx.fillStyle = g
  ctx.fillRect(x - R, y - R, R * 2, R * 2)
  ctx.restore()
}
