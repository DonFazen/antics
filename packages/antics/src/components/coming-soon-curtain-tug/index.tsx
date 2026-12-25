import { useEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { AnticHost, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ComingSoonCurtainTugProps extends AnticProps {
  /** The teaser for the unreleased feature. Blurred and not clickable until the curtain opens. */
  children?: ReactNode
  /** Launch day or the feature flag: the curtain draws fully open and the content becomes usable. */
  open?: boolean
  /** Blur on the teaser while the curtain is closed, in px. Default 5. */
  blur?: number
  /** Curtain colour. */
  color?: string
  /** Colour of the hem and the rail trim. */
  trim?: string
  /** Accessible name of the curtain while closed. */
  label?: string
  className?: string
  style?: CSSProperties
}

const FOLDS = 8
const REST = 0.05 // how far the closed curtain hangs apart, so a sliver always shows
const GATHER = 0.86 // share of a half that folds away when fully open

/**
 * A stage curtain over a feature that is not out yet. Grab a side and tug it
 * to peek at the blurred teaser; it swings shut again when you let go. When
 * `open` turns true it draws back for good.
 */
export function ComingSoonCurtainTug({
  children,
  open = false,
  blur = 5,
  color = '#9b2335',
  trim = '#e0b352',
  label = 'Peek behind the curtain',
  className,
  style,
  ...schedule
}: ComingSoonCurtainTugProps) {
  const enabled = useEnabled(schedule)
  const inner = useRef<HTMLDivElement | null>(null)
  const closed = enabled && !open
  // For each half (left, right): how open it is at the hem (b) and at the rail (t), and the hem's speed (v).
  const s = useRef({ b: [0.36, 0.36], v: [0, 0], t: [0.3, 0.3], grab: -1, gx: NaN, hold: 0 }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (w < 2 || h < 2) return false
    if (!pointer.down) s.grab = -1
    s.hold = Math.max(0, s.hold - dt)
    let live = s.hold > 0
    const half = w / 2 + 3

    for (let k = 0; k < 2; k++) {
      let to = open ? 1 : s.hold > 0 ? 0.42 : REST
      if (s.grab === k) {
        // The hem follows the hand with a rubber-band limit: a peek, never fully open.
        if (s.gx !== s.gx) s.gx = pointer.x
        const pull = Math.max(0, k ? pointer.x - s.gx : s.gx - pointer.x)
        to = 0.13 + 0.68 * (1 - Math.exp(-pull / (w * 0.2)))
        s.v[k] = 0
        s.b[k] += (to - s.b[k]) * (reduced ? 1 : Math.min(1, dt * 18))
        live = true
      } else if (reduced) {
        s.b[k] = to
        s.v[k] = 0
      } else {
        // let go: a soft spring swings it home with a little overshoot
        s.v[k] += ((to - s.b[k]) * 120 - s.v[k] * 11) * dt
        s.b[k] += s.v[k] * dt
      }
      // The rail end lags behind the hem and, on a tug, only opens part of the way.
      const top = open ? s.b[k] : s.b[k] * 0.45
      s.t[k] += (top - s.t[k]) * (reduced ? 1 : Math.min(1, dt * 5))
      if (Math.abs(s.v[k]) > 0.003 || Math.abs(to - s.b[k]) > 0.002 || Math.abs(top - s.t[k]) > 0.002) live = true

      const xt = half * (1 - GATHER * clamp(s.t[k], -0.04, 1.12))
      const xb = half * (1 - GATHER * clamp(s.b[k], -0.04, 1.12))
      /** A line hanging from the rail at fraction `f` of the cloth, sweeping aside lower down. */
      const hang = (f: number) => {
        ctx.moveTo(xt * f, 0)
        ctx.quadraticCurveTo(xt * f, h * 0.55, xb * f, h)
      }
      ctx.save()
      if (k) {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      }
      ctx.beginPath()
      hang(1)
      ctx.lineTo(0, h)
      ctx.lineTo(0, 0)
      ctx.fillStyle = color
      ctx.fill()
      ctx.clip() // folds and hem never spill past the edge of the cloth
      // hem
      ctx.beginPath()
      ctx.moveTo(0, h - 6)
      ctx.lineTo(xb - 1, h - 6)
      ctx.strokeStyle = trim
      ctx.lineWidth = 3
      ctx.stroke()
      // folds: a shadow in each valley, a highlight on each ridge
      const fold = (xt + xb) / 2 / FOLDS
      for (let lit = 0; lit < 2; lit++) {
        ctx.beginPath()
        for (let i = 1; i <= FOLDS; i++) hang((i - lit * 0.5) / FOLDS)
        ctx.strokeStyle = lit ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.3)'
        ctx.lineWidth = Math.max(1.5, fold * (lit ? 0.3 : 0.42))
        ctx.stroke()
      }
      ctx.restore()
    }

    // the rail
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, 10)
    ctx.fillStyle = 'rgba(0,0,0,.3)'
    ctx.fillRect(0, 0, w, 10)
    ctx.fillStyle = trim
    ctx.fillRect(0, 9.5, w, 1.5)
    return live && !reduced
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => wake(), [open])

  // Hidden content cannot be clicked, focused or read out until the curtain opens.
  useEffect(() => {
    if (inner.current) inner.current.inert = closed
  }, [closed])

  const press = (e: PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    s.grab = e.clientX < r.left + r.width / 2 ? 0 : 1
    s.gx = NaN
  }
  // From the keyboard there is nothing to drag: both halves part for a moment.
  const peek = (e: MouseEvent) => {
    if (e.detail) return
    s.hold = 1.1
    wake()
  }

  return (
    <AnticHost canvasRef={ref} className={className} style={{ overflow: 'hidden', borderRadius: 12, ...style }}>
      <div ref={inner} style={{ height: '100%', filter: closed ? `blur(${blur}px)` : 'none', transition: 'filter .7s' }}>
        {children}
      </div>
      {closed && (
        <button
          type="button"
          aria-label={label}
          onPointerDown={press}
          onClick={peek}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            width: '100%',
            height: '100%',
            padding: 0,
            border: 0,
            borderRadius: 'inherit',
            background: 'none',
            outlineOffset: -4,
            cursor: 'grab',
            touchAction: 'pan-y',
          }}
        />
      )}
    </AnticHost>
  )
}
