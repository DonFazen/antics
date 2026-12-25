import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface WaitPuttStripProps extends AnticProps {
  /** Real progress of the job, 0 to 1. The hole sits at this point of the bar. */
  value: number
  /** The job has finished: render `children` instead, in the same render. `value >= 1` does the same. */
  done?: boolean
  /** The result, shown the moment the job finishes. */
  children?: ReactNode
  /** Start with the green rolled out. Default false: the game is opt-in. */
  defaultOpen?: boolean
  /** Text of the button that rolls the green out. Default "Putt while you wait". */
  invite?: string
  /** Thickness of the progress bar in px. Default 8. */
  height?: number
  /** Colour of the progress fill and the flag. */
  bar?: string
  /** Colour of the progress track. */
  track?: string
  /** Colour of the green. */
  green?: string
  /** Colour of the ball, the putter and the score. */
  ball?: string
  /** Accessible name of the progress bar. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const PAD = 16 // the bar, and the hole's travel, are inset this far
const BY = 31 // the line the ball rolls on
const SLOW = 150 // px/s: any faster and the ball skips over the hole
const DRAG = 1.6 // rolling friction, 1/s

/**
 * A long wait with an optional putting green on top of the progress bar. The
 * hole sits at the real percentage; drag back and let go to putt. The green
 * and the bar are replaced by the result the moment the job finishes.
 */
export function WaitPuttStrip({
  value,
  done = false,
  children,
  defaultOpen = false,
  invite = 'Putt while you wait',
  height = 8,
  bar = '#6ea8fe',
  track = 'rgba(128,140,165,.25)',
  green = 'rgba(60,170,110,.3)',
  ball = '#f4f6fb',
  label = 'Loading',
  className,
  style,
  ...schedule
}: WaitPuttStripProps) {
  const enabled = useEnabled(schedule)
  const [open, setOpen] = useState(defaultOpen)
  const s = useRef({
    x: -1,
    v: 0,
    /** Where the hole was on the previous frame; it moves in jumps. */
    hx: -1,
    /** How far the putter is drawn back, px. Its sign is the side it is on. */
    pull: 0,
    drag: false,
    x0: 0,
    /** When the Space key went down, ms; 0 while it is up. */
    key: 0,
    sink: 0,
    hop: 0,
    sunk: 0,
    putts: 0,
  }).current
  const v = clamp(value || 0, 0, 1)
  const over = done || v >= 1

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    const hx = PAD + v * (w - PAD * 2)
    const tee = hx < w / 2 ? w - 22 : 22
    if (s.x < 0) s.x = tee
    s.x = clamp(s.x, 12, w - 12)
    let hole = s.hx < 0 ? hx : s.hx
    s.hx = hx

    // a held key swings the putter back and forth; letting go putts toward the hole
    if (s.key) {
      const p = ((performance.now() - s.key) / 1100) % 2
      s.pull = (hx > s.x ? -90 : 90) * (p > 1 ? 2 - p : p)
    }

    // Without motion the same putt is played out at once and only its end is drawn.
    let steps = 0
    do {
      const step = reduced ? 1 / 60 : dt
      if (s.sink > 0) {
        if ((s.sink -= step) <= 0) s.x = tee
      } else if (s.v) {
        const from = s.x
        s.x += s.v * step
        s.v *= Math.exp(-DRAG * step)
        if (s.x < 12 || s.x > w - 12) {
          s.x = clamp(s.x, 12, w - 12)
          s.v *= -0.5
        }
        if ((from - hole) * (s.x - hx) <= 0) {
          if (Math.abs(s.v) < SLOW) {
            s.v = 0
            s.x = hx
            s.sink = 0.3
            s.sunk++
          } else s.hop = 0.25
        }
        if (Math.abs(s.v) < 8) s.v = 0
      } else if (!s.drag && !s.key && (Math.abs(s.x - hx) < 4 || (s.x - hole) * (s.x - hx) < 0)) {
        // the hole came to the ball, or jumped right over it
        s.x = hx
        s.sink = 0.3
        s.sunk++
      }
      hole = hx
    } while (reduced && (s.v || s.sink > 0) && ++steps < 3000)
    if (reduced) s.hop = 0

    ctx.clearRect(0, 0, w, h)
    // hole and flag
    ctx.fillStyle = 'rgba(0,0,0,.6)'
    ctx.beginPath()
    ctx.ellipse(hx, BY + 3, 7, 3, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = ctx.strokeStyle = bar
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(hx, BY + 3)
    ctx.lineTo(hx, 7)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(hx, 6)
    ctx.lineTo(hx + 11, 10)
    ctx.lineTo(hx, 14)
    ctx.fill()
    const flip = hx > w - 52
    ctx.font = '600 10px system-ui,sans-serif'
    ctx.textAlign = flip ? 'right' : 'left'
    ctx.fillStyle = ball
    ctx.fillText(`${Math.floor(v * 100)}%`, hx + (flip ? -5 : 15), 14)

    // score, on the side away from the flag
    ctx.globalAlpha = 0.75
    const score = s.putts || s.sunk ? `${s.sunk} sunk · ${s.putts} putt${s.putts === 1 ? '' : 's'}` : 'Drag back and let go'
    const right = hx < ctx.measureText(score).width + 15 // no room for it left of the flag
    ctx.textAlign = right ? 'right' : 'left'
    ctx.fillText(score, right ? w - 9 : 9, 14)

    // putter and aim
    if (s.pull) {
      const side = s.pull < 0 ? -1 : 1
      const mag = Math.abs(s.pull)
      ctx.globalAlpha = 0.9
      ctx.fillRect(s.x + side * (8 + mag * 0.4) - 1.5, BY - 9, 3, 15)
      for (let i = 1; i <= 4; i++) {
        ctx.globalAlpha = 0.7 - i * 0.13
        ctx.fillRect(s.x - side * (8 + i * mag * 0.22) - 1, BY - 1, 2, 2)
      }
    }

    // ball
    let y = BY
    let r = 5
    if (s.sink > 0) {
      r *= s.sink / 0.3
      y += 3
    }
    if (s.hop > 0) {
      y -= Math.sin((s.hop / 0.25) * Math.PI) * 6
      s.hop -= dt
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(0,0,0,.28)'
    ctx.beginPath()
    ctx.ellipse(s.x, BY + 5, r, r * 0.3, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = ball
    ctx.beginPath()
    ctx.arc(s.x, y, r, 0, TAU)
    ctx.fill()
    return s.drag || !!s.key || !!s.v || s.sink > 0 || s.hop > 0
  }

  const { ref, wake } = useAnticCanvas(draw, enabled && open && !over)

  // Progress moved the hole: draw it.
  useEffect(wake)
  // The next wait starts with a fresh card.
  useEffect(() => {
    s.x = s.hx = -1
    s.v = s.pull = s.key = s.sink = s.hop = s.sunk = s.putts = 0
    s.drag = false
  }, [over])

  if (over) return <>{children}</>

  const putt = () => {
    // a ball that is still rolling can be hit again; one in the hole cannot
    if (Math.abs(s.pull) > 3 && s.sink <= 0) {
      s.v = -s.pull * 9
      s.putts++
    }
    s.pull = s.key = 0
    s.drag = false
    wake()
  }
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button || s.key) return
    e.currentTarget.setPointerCapture(e.pointerId)
    s.drag = true
    s.x0 = e.clientX
  }
  const onPointerMove = (e: ReactPointerEvent) => {
    if (s.drag) s.pull = clamp(e.clientX - s.x0, -90, 90)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (e.repeat || s.key || s.drag) return
    s.key = performance.now()
    wake()
  }

  return (
    <div className={className} style={style} data-antic="">
      {enabled && open && (
        <AnticHost canvasRef={ref} style={{ marginBottom: 8 }}>
          <div
            role="button"
            tabIndex={0}
            aria-label="Putting green. Drag back and let go to putt, or hold Space and release."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => s.drag && putt()}
            onPointerCancel={() => {
              s.pull = 0
              s.drag = false
            }}
            onKeyDown={onKeyDown}
            onKeyUp={() => s.key && putt()}
            onBlur={() => {
              s.pull = s.key = 0
            }}
            style={{
              height: 48,
              boxSizing: 'border-box',
              borderRadius: 10,
              border: `1px solid ${green}`,
              background: `repeating-linear-gradient(90deg,#0000 0 28px,rgba(255,255,255,.06) 28px 56px),${green}`,
              cursor: 'grab',
              touchAction: 'none',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              outlineOffset: 2,
              WebkitTapHighlightColor: 'transparent',
            }}
          />
        </AnticHost>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.floor(v * 100)}
        style={{ margin: `0 ${PAD}px`, height, borderRadius: height / 2, background: track, overflow: 'hidden' }}
      >
        <div style={{ width: `${v * 100}%`, height: '100%', borderRadius: height / 2, background: bar }} />
      </div>
      {enabled && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          style={{
            font: 'inherit',
            fontSize: '0.85em',
            color: 'inherit',
            background: 'none',
            border: 0,
            margin: `6px ${PAD}px 0`,
            padding: 0,
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          {open ? 'Put the putter away' : invite}
        </button>
      )}
    </div>
  )
}
