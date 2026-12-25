import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ProgressTrackRunnerProps extends AnticProps {
  /** Real progress, 0 to 1. The runner is always at this point; at 1 the game clears at once. */
  value: number
  /** Bar height in px. Default 10. */
  height?: number
  /** Fill colour. */
  color?: string
  /** Colour of the empty track. */
  trackColor?: string
  /** Colour of the little runner. */
  runnerColor?: string
  /** Colour of the hurdles, the finish flag and the streak number. */
  hurdleColor?: string
  /** Accessible name. Default "Progress". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Hurdle {
  x: number
  /** 0 standing, 1 cleared, 2 knocked over. */
  hit: number
  /** Seconds since it was cleared or knocked. */
  age: number
}

const TOP = 46 // canvas reach above the bar, for the jump
const SIDE = 14
const BOTTOM = 6
const JUMP = 215 // px/s take-off speed
const GRAVITY = 900
const CLEAR = 7 // height in px the feet need to pass a hurdle
const MAX_HURDLES = 12

/**
 * A progress bar with a small runner on its leading edge and hurdles on the
 * stretch ahead. Click, tap or press space to jump them. The runner only
 * moves when real progress does, so it reaches the flag exactly when the job
 * is done, and then the whole game is gone.
 */
export function ProgressTrackRunner({
  value,
  height = 10,
  color = '#4f8cff',
  trackColor = 'rgba(128,140,165,.25)',
  runnerColor = '#f6f3ea',
  hurdleColor = '#ffb454',
  label = 'Progress',
  className,
  style,
  ...schedule
}: ProgressTrackRunnerProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const s = useRef({
    hurdles: [] as Hurdle[],
    shown: -1,
    laid: 0, // bar width the hurdles were laid out for
    y: 0, // height of the feet above the track
    vy: 0,
    stride: 0,
    trip: 0,
    streak: 0,
    pop: 9, // seconds since the streak number popped up
    popX: 0,
    wasDown: false,
    hop: false,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const bw = w - SIDE * 2
    const bh = h - TOP - BOTTOM
    ctx.clearRect(0, 0, w, h)
    if (bh <= 0 || bw <= bh) return false
    const full = v >= 1
    const fresh = s.shown < 0 || v < s.shown - 1e-4
    const before = s.shown
    // Follow the real value closely; never lag behind completion or a reset.
    s.shown = full || reduced || fresh ? v : s.shown + (v - s.shown) * Math.min(1, dt * 14)
    const edge = SIDE + s.shown * bw

    if (fresh || s.laid !== bw) {
      // lay hurdles on the stretch still to come
      s.laid = bw
      s.hurdles.length = 0
      s.streak = 0
      for (let x = edge + rand(55, 80); x < SIDE + bw - 34 && s.hurdles.length < MAX_HURDLES; x += rand(58, 112)) {
        s.hurdles.push({ x, hit: 0, age: 0 })
      }
    }

    /* fill */
    const fw = s.shown * bw
    if (fw > 0.5) {
      ctx.save()
      pill(ctx, SIDE, TOP, bw, bh)
      ctx.clip()
      const pw = Math.max(fw, bh)
      pill(ctx, edge - pw, TOP, pw, bh)
      ctx.fillStyle = color
      ctx.fill()
      ctx.restore()
    }
    // a press on the bar or in the jump space above it
    if (pointer.down && !s.wasDown && pointer.inside) s.hop = true
    s.wasDown = pointer.down
    if (full) {
      s.hurdles.length = 0
      s.y = s.vy = 0
      return false
    }

    /* jump */
    if (s.hop && !s.y && !reduced) s.vy = JUMP
    s.hop = false
    if (s.y || s.vy) {
      s.y += s.vy * dt
      s.vy -= GRAVITY * dt
      if (s.y <= 0) s.y = s.vy = 0
    }
    const pace = dt > 0 && before >= 0 ? ((s.shown - before) * bw) / dt : 0
    s.stride += dt * (8 + Math.min(Math.abs(pace), 200) * 0.06)
    s.trip = Math.max(0, s.trip - dt * 2.4)
    s.pop += dt

    /* finish flag */
    const fx = SIDE + bw - 4
    ctx.strokeStyle = trackColor
    ctx.fillStyle = hurdleColor
    ctx.lineWidth = 1.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(fx, TOP)
    ctx.lineTo(fx, TOP - 19)
    ctx.stroke()
    const wave = reduced ? 0 : Math.sin(t * 4) * 1.5
    ctx.beginPath()
    ctx.moveTo(fx, TOP - 19)
    ctx.quadraticCurveTo(fx - 5, TOP - 17 + wave, fx - 10, TOP - 15.5 - wave)
    ctx.lineTo(fx, TOP - 11)
    ctx.fill()

    /* hurdles */
    ctx.strokeStyle = hurdleColor
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    for (let i = s.hurdles.length - 1; i >= 0; i--) {
      const d = s.hurdles[i]
      if (!d.hit && edge >= d.x - 5) {
        // the runner is here: over it, or through it
        if (reduced) {
          s.hurdles.splice(i, 1)
          continue
        }
        if (s.y > CLEAR) {
          d.hit = 1
          d.age = 0
          s.streak++
          s.pop = 0
          s.popX = d.x
        } else if (s.vy <= 0 && ((d.age += dt) > 0.07 || edge > d.x + 3)) {
          // a jump that starts a blink late still counts, so nobody trips over a hurdle they are above
          d.hit = 2
          d.age = 0
          s.streak = 0
          s.trip = 1
        }
      }
      if (d.hit) d.age += dt
      const fade = d.hit ? 1 - d.age / (d.hit > 1 ? 0.9 : 0.45) : 1
      if (fade <= 0) {
        s.hurdles.splice(i, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(d.x + 3, TOP)
      if (d.hit > 1) ctx.rotate((1 - Math.pow(1 - Math.min(1, d.age * 5), 2)) * 1.45)
      ctx.beginPath()
      ctx.moveTo(-6, -1)
      ctx.lineTo(-6, -10)
      ctx.lineTo(0, -10)
      ctx.lineTo(0, -1)
      ctx.stroke()
      ctx.restore()
    }

    /* streak number */
    if (s.pop < 0.8 && s.streak) {
      ctx.globalAlpha = 1 - s.pop / 0.8
      ctx.font = '700 12px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('+' + s.streak, s.popX, TOP - 22 - s.pop * 18)
      ctx.globalAlpha = 1
    }

    /* runner: feet on the leading edge of the fill */
    const air = s.y > 0
    const swing = reduced ? 0.5 : Math.sin(s.stride)
    const bob = air || reduced ? 0 : Math.abs(Math.cos(s.stride)) * 1.5
    ctx.save()
    ctx.translate(edge, TOP - s.y)
    ctx.rotate(s.trip * Math.sin(s.trip * 9) * 0.45 + (air ? -0.12 : 0.08))
    ctx.strokeStyle = runnerColor
    ctx.fillStyle = runnerColor
    ctx.lineWidth = 2
    ctx.beginPath() // legs
    ctx.moveTo(-2, -8 - bob)
    ctx.lineTo(air ? -5 : -2 - swing * 4.5, air ? -3 : -Math.max(0, -swing) * 2.5)
    ctx.moveTo(2, -8 - bob)
    ctx.lineTo(air ? 6 : 2 + swing * 4.5, air ? -4 : -Math.max(0, swing) * 2.5)
    ctx.stroke()
    ctx.beginPath() // body
    ctx.arc(0, -13 - bob, 6.5, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = hurdleColor // headband, trailing behind
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-5.5, -16 - bob)
    ctx.quadraticCurveTo(-9, -17 - bob, -12, -15 - bob + (reduced ? 0 : Math.sin(s.stride * 1.3) * 2))
    ctx.stroke()
    ctx.fillStyle = 'rgba(20,26,40,.9)' // eye
    ctx.beginPath()
    ctx.arc(3, -14 - bob, 1.2, 0, TAU)
    ctx.fill()
    ctx.restore()

    return !reduced
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(() => wake(), [v])

  const hop = () => {
    s.hop = true
    wake()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (!enabled || v >= 1 || (e.key !== ' ' && e.key !== 'ArrowUp' && e.key !== 'Enter')) return
    e.preventDefault() // keep space from scrolling the page while the bar has focus
    if (!e.repeat) hop()
  }

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      tabIndex={enabled && v < 1 ? 0 : undefined}
      onKeyDown={onKeyDown}
      className={className}
      style={style}
    >
      <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BOTTOM, SIDE]}>
        <div style={{ height, borderRadius: height / 2, background: trackColor, overflow: 'hidden', userSelect: 'none', WebkitUserSelect: 'none', cursor: enabled && v < 1 ? 'pointer' : undefined }}>
          {/* The plain fill. The canvas paints over it while the antic is on. */}
          <div style={{ width: `${v * 100}%`, height: '100%', borderRadius: height / 2, background: color, opacity: enabled ? 0 : 1 }} />
        </div>
      </AnticHost>
    </div>
  )
}

/** A horizontal capsule path. Needs `w >= h`. */
function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2
  ctx.beginPath()
  ctx.arc(x + r, y + r, r, TAU / 4, TAU * 0.75)
  ctx.arc(x + w - r, y + r, r, -TAU / 4, TAU / 4)
  ctx.closePath()
}
