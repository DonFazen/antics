import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface QueueLineShuffleProps extends AnticProps {
  /** The user's real place in line: 1 means next. */
  position: number
  /** How many are in the line in total, the user included. */
  total: number
  /** It is the user's turn: render `children` instead, in the same render. Position 0 does the same. */
  done?: boolean
  /** What the user was waiting for, shown once it is their turn. */
  children?: ReactNode
  /** Most dots drawn at once (3 to 40); a longer line shows "+N" at the cut ends. Default 15. */
  maxDots?: number
  /** Dot diameter in px. Default 14. */
  size?: number
  /** Colour of everybody else. */
  color?: string
  /** Colour of the user's own dot. */
  you?: string
  /** Accessible name. Default "Your place in line". */
  label?: string
  className?: string
  style?: CSSProperties
}

const MAX = 40
const HIDDEN: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }

/**
 * The user's place in line as a row of dots with their own highlighted. The
 * row shuffles forward on every real position update; click a dot and it hops
 * while its neighbours answer. Gone the moment it is the user's turn.
 */
export function QueueLineShuffle({
  position,
  total,
  done = false,
  children,
  maxDots = 15,
  size = 14,
  color = '#7f8aa3',
  you = '#6ea8fe',
  label = 'Your place in line',
  className,
  style,
  ...schedule
}: QueueLineShuffleProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    /** How many slots behind its place each drawn dot still is. */
    off: new Float32Array(MAX),
    tmp: new Float32Array(MAX),
    n: -1,
    pos: 0,
    view: 0,
    /** slot, age: dots that were served and are walking out. */
    leavers: [] as number[][],
    /** centre dot, age: hops spreading along the line. */
    hops: [] as number[][],
    left: 0,
    gap: 1,
  }).current

  const pos = Math.max(1, Math.floor(position) || 0)
  const tot = Math.max(pos, Math.floor(total) || 0)
  const shown = Math.min(tot, clamp(maxDots, 3, MAX))
  /** Index in the line of the first drawn dot: the window follows the user. */
  const view = clamp(pos - 1 - Math.floor(shown * 0.6), 0, tot - shown)
  const me = pos - 1 - view
  const over = done || position < 1

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    const { off, tmp, leavers, hops } = s
    const behind = tot - view - shown
    const r = size / 2
    const cy = 16 + r
    const base = cy + r + 3
    const left = (s.left = (view ? 30 : 20) + r)
    const gap = (s.gap = Math.min(size * 1.8, (w - (behind ? 30 : 8) - r - left) / Math.max(1, shown - 1)))
    let moving = false
    ctx.clearRect(0, 0, w, h)

    if (s.n < 0) {
      off.fill(0)
      hops.push([me, -0.7]) // one hop on arrival shows which dot is you, and that it is a toy
    } else if (pos !== s.pos || view !== s.view || shown !== s.n) {
      // The line moved. Dot i is the one that stood at i + k + (window shift) before,
      // and it now has k more slots to walk.
      const k = s.pos - pos
      const sh = k + view - s.view
      if (!view && !s.view) for (let j = 0; j < Math.min(k, 4, s.n); j++) leavers.push([j + off[j], 0])
      for (let i = 0; i < shown; i++) {
        const j = i + sh
        tmp[i] = reduced ? 0 : clamp(j >= 0 && j < s.n ? off[j] + k : k + 2, -3, 3)
      }
      off.set(tmp)
      for (const p of hops) p[0] -= sh // a hop stays with its dot
    }
    s.n = shown
    s.pos = pos
    s.view = view
    if (reduced) leavers.length = hops.length = 0

    // floor, door at the front, and how many are out of view
    ctx.lineCap = 'round'
    ctx.strokeStyle = ctx.fillStyle = color
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(6, base)
    ctx.lineTo(w - 6, base)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.font = '600 11px system-ui,sans-serif'
    ctx.textAlign = 'left'
    if (view) ctx.fillText(`+${view}`, 2, cy + 4)
    else {
      ctx.strokeStyle = you
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(7, base)
      ctx.lineTo(7, cy - size)
      ctx.lineTo(14, cy - size)
      ctx.stroke()
    }
    ctx.textAlign = 'right'
    if (behind) ctx.fillText(`+${behind}`, w - 2, cy + 4)
    ctx.textAlign = 'center'

    for (let j = hops.length - 1; j >= 0; j--) {
      if ((hops[j][1] += dt) > 1.5) hops.splice(j, 1)
      else moving = true
    }

    const ease = 1 - Math.exp(-10 * dt)
    const body = (x: number, y: number, stretch: number, fill: string, alpha: number) => {
      ctx.globalAlpha = alpha
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.ellipse(x, y - r * stretch, r * (1 - stretch), r * (1 + stretch), 0, 0, TAU)
      ctx.fill()
      // eyes on the front
      ctx.fillStyle = 'rgba(0,0,0,.6)'
      ctx.beginPath()
      ctx.arc(x - r * 0.55, y - r * 0.2, r * 0.15, 0, TAU)
      ctx.arc(x - r * 0.05, y - r * 0.2, r * 0.15, 0, TAU)
      ctx.fill()
    }

    for (let j = leavers.length - 1; j >= 0; j--) {
      const l = leavers[j]
      l[0] -= 5 * dt
      if ((l[1] += dt) > 0.45) leavers.splice(j, 1)
      else body(left + l[0] * gap, cy - Math.abs(Math.sin(l[0] * Math.PI)) * 2.5, 0, color, 1 - l[1] / 0.45)
      moving = true
    }

    for (let i = 0; i < shown; i++) {
      // follow the dot in front, a beat late: the step forward runs down the line
      const lead = i ? Math.max(0, off[i - 1]) : 0
      off[i] += (lead - off[i]) * ease
      if (Math.abs(off[i]) < 0.004 && lead < 0.004) off[i] = 0
      else moving = true

      let hop = 0
      for (const p of hops) {
        const d = Math.abs(i - p[0])
        const u = p[1] - d * 0.07
        if (u > 0 && u < 0.36) hop = Math.max(hop, 11 * Math.exp(-d * 0.35) * Math.sin((u / 0.36) * Math.PI))
      }
      const slot = i + off[i]
      const x = left + slot * gap
      const y = cy - hop - (off[i] ? Math.abs(Math.sin(slot * Math.PI)) * 2.5 : 0)
      // dots fade toward an end where the line carries on out of view
      // (and before they would walk through the "+N")
      const edge = (Math.min(view ? i + 1 : 3, behind ? shown - i : 3, 3) / 3) * (behind ? clamp((w - 22 - x) / gap, 0, 1) : 1)
      body(x, y, Math.min(hop * 0.018, 0.2), i === me ? you : color, edge)
      if (i === me) {
        ctx.globalAlpha = 0.45
        ctx.strokeStyle = you
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(x, y, r + 3.5, 0, TAU)
        ctx.stroke()
        ctx.globalAlpha = 1
        ctx.fillStyle = you
        ctx.font = '600 10px system-ui,sans-serif'
        ctx.fillText('you', x, base + 13)
      }
    }
    ctx.globalAlpha = 1
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled && !over)

  // A position update, or a new size: draw it.
  useEffect(wake)
  // The next wait starts as a fresh line.
  useEffect(() => {
    s.n = -1
    s.leavers.length = s.hops.length = 0
  }, [over])

  if (over) return <>{children}</>

  const hop = (i: number) => {
    if (i < 0 || i >= shown) return
    if (s.hops.length > 5) s.hops.shift()
    s.hops.push([i, 0])
    wake()
  }
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!e.button) hop(Math.round((e.clientX - e.currentTarget.getBoundingClientRect().left - s.left) / s.gap))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    hop(me)
  }

  return (
    <div className={className} style={style} data-antic="">
      <span role="status" style={enabled ? HIDDEN : undefined}>
        {label}: {pos} of {tot}
      </span>
      {enabled && (
        <AnticHost canvasRef={ref}>
          <div
            role="button"
            tabIndex={0}
            aria-label="Make your dot hop"
            onPointerDown={onPointerDown}
            onKeyDown={onKeyDown}
            style={{ height: size + 36, cursor: 'pointer', borderRadius: 8, outlineOffset: 2, userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
          />
        </AnticHost>
      )}
    </div>
  )
}
