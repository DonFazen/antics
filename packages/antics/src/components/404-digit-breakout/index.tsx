import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, useReducedMotion, type AnticProps, type Frame } from '../../core'

export interface DigitBreakout404Props extends AnticProps {
  /** The not-found message and its home and search links. Always shown above the playfield. */
  children?: ReactNode
  /** Suggested pages, revealed in the playfield once the last brick is gone. */
  reveal?: ReactNode
  /** Called when the last brick breaks. */
  onClear?: () => void
  /** Height of the playfield, in px. Default 190. */
  height?: number
  /** Brick colours, one per brick row from the top. */
  colors?: string[]
  /** Paddle, ball and hint colour. Default a soft white; pass a dark colour on light pages. */
  color?: string
  /** Hint drawn before a serve. Also the playfield's accessible label. */
  hint?: string
  /** Text of the button that rebuilds the bricks. Default "Play again". */
  againLabel?: string
  className?: string
  style?: CSSProperties
}

const READY = 0
const PLAY = 1
const WON = 2

/* 404 as 4 x 5 brick digits, one bit per brick, most significant bit on the left */
const FOUR = [9, 9, 15, 1, 1]
const DIGITS = [FOUR, [15, 9, 9, 9, 15], FOUR]
const COLS = 14
/** Column and row of every brick, flattened. */
const BRICKS: number[] = []
DIGITS.forEach((rows, d) =>
  rows.forEach((bits, r) => {
    for (let c = 0; c < 4; c++) if (bits & (8 >> c)) BRICKS.push(d * 5 + c, r)
  }),
)
const N = BRICKS.length / 2
const BITS = 24
const R = 5 // ball radius
const PW = 64 // paddle width
const DEFAULT_COLORS = ['#ff6b6b', '#ff9f5a', '#ffd166', '#5ad4a6', '#5cc8f5']

/**
 * The digits 404 are built from bricks, with a paddle and a ball under them.
 * Move the paddle with the pointer or the arrow keys, serve with a click or
 * Space, and break all of the bricks to reveal the suggested pages. A missed
 * ball simply comes back to the paddle. The page's own links stay above the
 * playfield the whole time.
 */
export function DigitBreakout404({
  children,
  reveal,
  onClear,
  height = 190,
  colors = DEFAULT_COLORS,
  color = '#e8ecf3',
  hint = 'Click or press Space to serve. Arrow keys move the paddle.',
  againLabel = 'Play again',
  className,
  style,
  ...schedule
}: DigitBreakout404Props) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [won, setWon] = useState(false)
  const field = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    phase: READY,
    alive: new Uint8Array(N).fill(1),
    left: N,
    px: -1, // paddle centre
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    sp: 0,
    dry: 0, // paddle hits since a brick last broke
    l: false,
    r: false,
    mouse: false, // the pointer steers until a key is used
    bits: Array.from({ length: BITS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, c: '' })),
    bit: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced: still }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (w < 40) return false
    const bw = Math.min(26, (w - 16) / COLS)
    const bh = bw / 2
    const x0 = (w - bw * COLS) / 2
    const y0 = 14
    const py = h - 14
    if (s.px < 0) s.px = w / 2

    if (!still && s.phase !== WON) {
      if (s.l || s.r) s.px += (+s.r - +s.l) * 460 * dt
      // Follow sideways even when the hand strays off the playfield, so a fast swipe reaches the end.
      else if (s.mouse) s.px += (pointer.x - s.px) * Math.min(1, dt * 22)
    }
    s.px = clamp(s.px, PW / 2 + 2, w - PW / 2 - 2)

    if (s.phase === PLAY) {
      const steps = Math.ceil((s.sp * dt) / 4)
      const q = dt / steps
      for (let n = 0; n < steps && s.phase === PLAY; n++) {
        s.x += s.vx * q
        s.y += s.vy * q
        if (s.x < R) s.vx = Math.abs(s.vx)
        if (s.x > w - R) s.vx = -Math.abs(s.vx)
        if (s.y < R) s.vy = Math.abs(s.vy)
        if (s.vy > 0 && s.y + R >= py && s.y - R < py + 8 && Math.abs(s.x - s.px) < PW / 2 + R) {
          // Where the ball meets the paddle decides the angle it leaves at.
          let a = clamp((s.x - s.px) / (PW / 2), -1, 1) * 1.05 + rand(-0.06, 0.06)
          if (++s.dry > 4) {
            // Four returns with nothing broken: send this one at a brick, so the last few never drag on.
            const i = s.alive.indexOf(1, (Math.random() * N) | 0)
            const j = (i < 0 ? s.alive.indexOf(1) : i) * 2
            a = clamp(Math.atan2(x0 + (BRICKS[j] + 0.5) * bw - s.x, py - y0 - (BRICKS[j + 1] + 0.5) * bh), -1.05, 1.05)
          }
          s.vx = s.sp * Math.sin(a)
          s.vy = -s.sp * Math.cos(a)
          s.y = py - R
        }
        if (s.y > h + R * 2) s.phase = READY // missed: the ball returns to the paddle
        for (let i = 0; i < N; i++) {
          if (!s.alive[i]) continue
          const bx = x0 + BRICKS[i * 2] * bw
          const by = y0 + BRICKS[i * 2 + 1] * bh
          const dx = s.x - clamp(s.x, bx, bx + bw)
          const dy = s.y - clamp(s.y, by, by + bh)
          if (dx * dx + dy * dy > R * R) continue
          s.alive[i] = 0
          s.left--
          s.dry = 0
          if (Math.abs(dx) > Math.abs(dy)) s.vx = Math.abs(s.vx) * Math.sign(dx)
          else s.vy = dy ? Math.abs(s.vy) * Math.sign(dy) : -s.vy
          const f = Math.min(380, s.sp + 3) / s.sp
          s.sp *= f
          s.vx *= f
          s.vy *= f
          for (let k = 0; k < 3; k++) {
            const b = s.bits[(s.bit = (s.bit + 1) % BITS)]
            b.x = bx + bw * rand(0.2, 0.8)
            b.y = by + bh / 2
            b.vx = rand(-90, 90)
            b.vy = rand(-150, -20)
            b.a = 0.6
            b.c = colors[BRICKS[i * 2 + 1] % colors.length]
          }
          if (!s.left) {
            s.phase = WON
            setWon(true)
            onClear?.()
          }
          break
        }
      }
    }
    if (s.phase === READY) {
      s.x = s.px
      s.y = py - R
    }

    /* bricks */
    for (let i = 0; i < N; i++) {
      if (!s.alive[i]) continue
      ctx.fillStyle = colors[BRICKS[i * 2 + 1] % colors.length]
      ctx.beginPath()
      ctx.roundRect(x0 + BRICKS[i * 2] * bw + 1, y0 + BRICKS[i * 2 + 1] * bh + 1, bw - 2, bh - 2, 2.5)
      ctx.fill()
    }
    if (still) return false

    /* fragments of broken bricks */
    let live = false
    for (const b of s.bits) {
      if (b.a <= 0) continue
      b.a -= dt
      b.vy += 520 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      live = true
      ctx.globalAlpha = clamp(b.a / 0.4, 0, 1)
      ctx.fillStyle = b.c
      ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3)
    }
    ctx.globalAlpha = 1
    if (s.phase === WON) return live

    /* paddle, ball, hint and count */
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(s.px - PW / 2, py, PW, 8, 4)
    ctx.arc(s.x, s.y, R, 0, TAU)
    ctx.fill()
    ctx.font = '600 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.globalAlpha = s.phase === READY ? 0.7 : 0.35
    const say = s.phase === READY ? hint : `${s.left} to go`
    const mid = (y0 + bh * 5 + py) / 2 + 2
    // Too long for one line: break at the space nearest the middle.
    let cut = -1
    if (ctx.measureText(say).width > w - 16) {
      const half = say.length >> 1
      const before = say.lastIndexOf(' ', half)
      const after = say.indexOf(' ', half)
      cut = after < 0 || half - before < after - half ? before : after
    }
    if (cut > 0) {
      ctx.fillText(say.slice(0, cut), w / 2, mid - 8, w - 16)
      ctx.fillText(say.slice(cut + 1), w / 2, mid + 8, w - 16)
    } else ctx.fillText(say, w / 2, mid, w - 16)
    ctx.globalAlpha = 1
    return s.phase === PLAY || live || s.l || s.r || (s.mouse && Math.abs(clamp(pointer.x, PW / 2 + 2, w - PW / 2 - 2) - s.px) > 0.5)
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const play = enabled && !reduced && !won

  const serve = () => {
    if (!play || s.phase !== READY) return
    const a = rand(-0.45, 0.45)
    s.sp = 250
    s.vx = s.sp * Math.sin(a)
    s.vy = -s.sp * Math.cos(a)
    s.phase = PLAY
    s.dry = 0
    wake()
  }
  const reset = () => {
    s.alive.fill(1)
    s.left = N
    s.phase = READY
    s.l = s.r = false
    setWon(false)
    field.current?.focus()
    wake()
  }
  const key = (e: KeyboardEvent, on: boolean) => {
    if (!play || e.target !== e.currentTarget) return
    if (e.key === 'ArrowLeft') s.l = on
    else if (e.key === 'ArrowRight') s.r = on
    else if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowUp') return
    else if (on && !e.repeat) serve()
    e.preventDefault()
    s.mouse = false
    wake()
  }
  const show = won || reduced || schedule.active === false

  return (
    <div className={className} style={style} data-antic="">
      {children}
      <div
        ref={field}
        role={play ? 'application' : undefined}
        tabIndex={play ? 0 : won ? -1 : undefined}
        aria-label={play ? hint : undefined}
        onPointerMove={() => (s.mouse = true)}
        onPointerDown={(e) => !e.button && serve()}
        onKeyDown={(e) => key(e, true)}
        onKeyUp={(e) => key(e, false)}
        onBlur={() => (s.l = s.r = false)}
        style={{
          position: 'relative',
          height,
          marginTop: 12,
          borderRadius: 8,
          outlineOffset: 2,
          cursor: play ? 'pointer' : undefined,
          touchAction: 'pan-y',
          userSelect: play ? 'none' : undefined,
          WebkitUserSelect: play ? 'none' : undefined,
        }}
      >
        <canvas
          ref={ref}
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: won ? 'center' : 'flex-end',
            gap: 12,
            opacity: show ? 1 : 0,
            visibility: show ? 'visible' : 'hidden',
            transition: show && !reduced ? 'opacity .6s' : undefined,
          }}
        >
          {reveal}
          {won && (
            <button
              type="button"
              onClick={reset}
              style={{
                font: 'inherit',
                fontSize: '.85em',
                color: 'inherit',
                background: 'none',
                border: '1px solid',
                borderRadius: 99,
                padding: '5px 14px',
                opacity: 0.75,
                cursor: 'pointer',
              }}
            >
              {againLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
