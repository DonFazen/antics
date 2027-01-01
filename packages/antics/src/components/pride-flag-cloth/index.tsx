import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface PrideFlagClothProps extends AnticProps {
  /** The element the flagpole stands on, usually a navbar. */
  children: ReactNode
  /** Flags to cycle through, each a list of stripe colours from top to bottom. */
  flags?: string[][]
  /** Where the pole stands, in px from the left edge. Negative counts from the right. Default 30. */
  offset?: number
  /** Steady background wind, 0 to 2. At 0 the flag hangs until the cursor stirs it. Default 1. */
  breeze?: number
  /** Pole colour. */
  pole?: string
  /** Called with the new flag index after a click. */
  onCycle?: (index: number) => void
  className?: string
  style?: CSSProperties
}

const hex = (list: string) => list.split(' ').map((c) => '#' + c)
const FLAGS = [
  hex('e40303 ff8c00 ffed00 008026 004dff 750787'), // rainbow
  hex('5bcefa f5a9b8 fff f5a9b8 5bcefa'), // trans
  hex('d60270 d60270 9b4f96 0038a8 0038a8'), // bi
  hex('ff218c ffd800 21b1ff'), // pan
  hex('d52d00 ff9a56 fff d362a4 a30262'), // lesbian
  hex('fcf434 fff 9c59d1 2c2c2c'), // non-binary
]

const C = 12 // cloth columns
const R = 8 // and rows
const N = C * R
const LX = 6.2
const LY = 6
const POLE = 80
const TOP = 152 // canvas reach above the element: room for the cloth to blow straight up
const SIDE = 84 // and to each side, so the flag can blow either way
const DIAG = Math.hypot(LX, LY)
const STEP = 1 / 90

/**
 * A small cloth flag on a pole standing on your navbar. It ripples in a light
 * breeze, cursor movement and scrolling blow it about, and clicking it
 * cycles through a set of pride flags.
 */
export function PrideFlagCloth({
  children,
  flags = FLAGS,
  offset = 30,
  breeze = 1,
  pole = '#c3c9d4',
  onCycle,
  className,
  style,
  ...schedule
}: PrideFlagClothProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    x: new Float32Array(N),
    y: new Float32Array(N),
    px: new Float32Array(N),
    py: new Float32Array(N),
    at: -1, // pole x the cloth was laid out for
    flag: 0,
    prev: 0,
    wipe: 1, // 0 to 1: the new flag sweeping out from the pole
    gx: 0, // gust from the cursor and scrolling
    gy: 0,
    acc: 0,
    tap: false, // a press waiting for the next frame
    scroll: 0,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const { x, y, px, py } = s
    const base = TOP // y of the element's top edge
    const poleX = clamp(SIDE + (offset < 0 ? w - SIDE * 2 + offset : offset), SIDE, w - SIDE)
    const y0 = base - POLE + 5
    ctx.clearRect(0, 0, w, h)

    if (s.at !== poleX) {
      // lay the cloth out already flying, so the first frame looks right
      for (let i = 0; i < N; i++) {
        const c = i % C
        x[i] = px[i] = poleX + c * LX * 0.96
        y[i] = py[i] = y0 + ((i / C) | 0) * LY + c * 1.5 + Math.sin(c * 0.75) * 2.4
      }
      s.at = poleX
      s.gy = 30 // enough of a stir to let a becalmed flag find its droop
    }

    /* a click on the flag or pole raises the next one */
    const mx = pointer.x - poleX
    const near = mx > -14 && mx < C * LX + 14 && pointer.y > y0 - 16 && pointer.y < base + 2
    if (s.tap && near && s.wipe >= 1) {
      s.prev = s.flag
      s.flag = (s.flag + 1) % flags.length
      s.wipe = reduced ? 1 : 0
      s.gy -= 500
      onCycle?.(s.flag)
    }
    s.tap = false
    s.wipe = reduced ? 1 : Math.min(1, s.wipe + dt * 2.6)

    let moving = !reduced && (breeze > 0 || s.wipe < 1)
    if (!reduced) {
      /* wind: steady breeze plus whatever the cursor stirs up nearby */
      const reach = clamp(1.5 - Math.hypot(mx - 36, pointer.y - y0 - 20) / 130, 0, 1)
      s.gx += pointer.vx * reach * dt * 9
      s.gy += pointer.vy * reach * dt * 6
      const fade = Math.exp(-2.2 * dt)
      s.gx = clamp(s.gx * fade, -2600, 2600)
      s.gy = clamp(s.gy * fade, -1500, 1500)
      // never less than a breath, so a slack flag droops beside the pole instead of folding into it
      const wind = Math.max(100, breeze * (620 + 170 * Math.sin(t * 0.9) + 110 * Math.sin(t * 2.3 + 1)) + s.gx)
      const lift = (wind - 100) / 800

      s.acc = Math.min(s.acc + dt, 0.05)
      let energy = 0
      while (s.acc >= STEP) {
        s.acc -= STEP
        for (let i = 0; i < N; i++) {
          const c = i % C
          if (!c) continue
          const r = (i / C) | 0
          // a travelling ripple stands in for the turbulence a real flag sheds
          const ripple = Math.sin(t * 8 - c * 0.95 + r * 0.3) * 1500 * lift
          const vx = (x[i] - px[i]) * 0.985
          const vy = (y[i] - py[i]) * 0.985
          px[i] = x[i]
          py[i] = y[i]
          x[i] += vx + wind * STEP * STEP
          y[i] += vy + (110 + s.gy + ripple) * STEP * STEP
          energy += vx * vx + vy * vy
        }
        for (let k = 0; k < 4; k++) {
          for (let i = 0; i < N; i++) {
            const c = i % C
            if (!c) {
              x[i] = poleX
              y[i] = y0 + (i / C) * LY
            }
            if (c < C - 1) link(x, y, i, i + 1, LX, !c)
            if (i + C < N) link(x, y, i, i + C, LY, !c)
            // stiffness: every other point is held apart, so a gust curls the cloth but cannot crumple it
            if (c < C - 2) link(x, y, i, i + 2, LX * 2, !c, 0.93)
            if (i + C * 2 < N) link(x, y, i, i + C * 2, LY * 2, !c, 0.97)
            if (c < C - 1 && i + C < N) {
              link(x, y, i, i + C + 1, DIAG, !c, 0.85)
              if (c) link(x, y, i + 1, i + C, DIAG, false, 0.85)
            }
          }
        }
      }
      if (energy > 0.02 || Math.abs(s.gx) + Math.abs(s.gy) > 8) moving = true
    }

    /* pole */
    ctx.lineCap = 'round'
    ctx.strokeStyle = pole
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(poleX, base)
    ctx.lineTo(poleX, base - POLE)
    ctx.stroke()
    ctx.fillStyle = '#e8b93c'
    ctx.beginPath()
    ctx.arc(poleX, base - POLE - 2, 3.4, 0, TAU)
    ctx.fill()

    // a drooping flag slips behind the element rather than over its content
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, base)
    ctx.clip()

    /* cloth: the old flag, then the new one sweeping over it from the pole */
    const split = Math.round(s.wipe * (C - 1))
    if (split < C - 1) stripes(ctx, s, flags[s.prev % flags.length], split, C - 1)
    if (split) stripes(ctx, s, flags[s.flag % flags.length], 0, split)

    /* light and shade from the slope of each fold */
    for (let c = 0; c < C - 1; c++) {
      const slope = (y[c + 1] - y[c] + y[N - C + c + 1] - y[N - C + c]) / (2 * LX) - 0.2
      ctx.fillStyle = slope > 0 ? `rgba(0,0,20,${Math.min(0.3, slope * 0.34)})` : `rgba(255,255,255,${Math.min(0.26, -slope * 0.4)})`
      ctx.beginPath()
      ctx.moveTo(x[c], y[c])
      ctx.lineTo(x[c + 1], y[c + 1])
      ctx.lineTo(x[N - C + c + 1], y[N - C + c + 1])
      ctx.lineTo(x[N - C + c], y[N - C + c])
      ctx.fill()
    }
    // a hairline so pale stripes still read on a light page
    ctx.strokeStyle = 'rgba(20,24,40,.28)'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    edge(ctx, s, 0, 0, C - 1)
    ctx.closePath()
    ctx.stroke()
    ctx.restore()

    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Scrolling is wind too: the flag lags behind the page.
  useEffect(() => {
    if (!enabled) return
    s.scroll = window.scrollY
    const onScroll = () => {
      const d = window.scrollY - s.scroll
      s.scroll += d
      s.gy -= clamp(d * 14, -900, 900)
      wake()
    }
    const press = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      // the page's own controls win over the toy
      if (!e.button && !(e.target as Element).closest?.('a,button,input,select,textarea,label,summary,[role=button],[contenteditable]')) s.tap = true
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointerdown', press)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointerdown', press)
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

interface Cloth {
  x: Float32Array
  y: Float32Array
}

/**
 * Pull two cloth points back to their rest distance. A pinned first point does not move.
 * With `slack`, only push them apart once they are closer than that share of it.
 */
function link(x: Float32Array, y: Float32Array, a: number, b: number, rest: number, pinned: boolean, slack = 0) {
  const dx = x[b] - x[a]
  const dy = y[b] - y[a]
  const d = Math.hypot(dx, dy) || 1
  if (slack) {
    rest *= slack
    if (d >= rest) return
  }
  const k = ((d - rest) / d) * (pinned ? 1 : 0.5)
  x[b] -= dx * k
  y[b] -= dy * k
  if (!pinned) {
    x[a] += dx * k
    y[a] += dy * k
  }
}

/** Trace the cloth from height `v` (in rows) down to its bottom edge, between two columns. */
function edge(ctx: CanvasRenderingContext2D, { x, y }: Cloth, v: number, c0: number, c1: number) {
  const r = Math.min(v | 0, R - 2)
  const f = v - r
  for (let c = c0; c <= c1; c++) {
    const i = r * C + c
    ctx.lineTo(x[i] + (x[i + C] - x[i]) * f, y[i] + (y[i + C] - y[i]) * f)
  }
  for (let q = r + 1; q < R; q++) ctx.lineTo(x[q * C + c1], y[q * C + c1])
  for (let c = c1; c >= c0; c--) ctx.lineTo(x[N - C + c], y[N - C + c])
}

/** Paint the stripes top to bottom, each one running to the bottom edge so no seams show. */
function stripes(ctx: CanvasRenderingContext2D, cloth: Cloth, colors: string[], c0: number, c1: number) {
  for (let k = 0; k < colors.length; k++) {
    ctx.fillStyle = colors[k]
    ctx.beginPath()
    edge(ctx, cloth, (k / colors.length) * (R - 1), c0, c1)
    ctx.fill()
  }
}
