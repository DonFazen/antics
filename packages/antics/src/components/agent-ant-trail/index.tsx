import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface AgentAntTrailProps extends AnticProps {
  /**
   * Labels of the real tool calls made so far, oldest first. Append to it as
   * the run goes on: every new entry sends out one ant carrying that crumb.
   */
  calls: readonly string[]
  /** The run has finished: render `children` instead, in the same render. */
  done?: boolean
  /** The final answer or summary, shown once `done` is true. */
  children?: ReactNode
  /** Height of the trail in px. Default 96. */
  height?: number
  /** Colour of the ants, the trail and the labels. */
  color?: string
  /** Colour of the crumbs and the nest counter. */
  crumb?: string
  /** Colour of the nest mound and the pebbles. */
  nest?: string
  /** What assistive technology hears before the first call. Default "Working". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Ant {
  x: number
  label: string
  /** Seconds since it set out; scouts keep 0. */
  age: number
  /** 1 walks to the nest, -1 walks away from it. */
  dir: number
  /** Carries a real call. Scouts (false) only pace the trail. */
  crumb: boolean
}

interface Pebble {
  x: number
  y: number
  /** 0 to 1 as it lands, back to 0 when picked up. */
  size: number
  gone: boolean
  /** How far the trail swerves here now, and how far it needs to, in px. */
  off: number
  to: number
}

const MAX_ANTS = 24
const MAX_PEBBLES = 6
const HIDDEN: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }
const scouts = (): Ant[] => [
  { x: 90, label: '', age: 0, dir: 1, crumb: false },
  { x: 230, label: '', age: 0, dir: -1, crumb: false },
]

/**
 * A long agent run as an ant trail: every real tool call is an ant carrying a
 * labelled crumb to the nest. Hover an ant to read its call, click to drop a
 * pebble and the trail bends around it. Gone the moment the run is done.
 */
export function AgentAntTrail({
  calls,
  done = false,
  children,
  height = 96,
  color = '#aab4c8',
  crumb = '#f5c56b',
  nest = 'rgba(128,140,165,.45)',
  label = 'Working',
  className,
  style,
  ...schedule
}: AgentAntTrailProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    ants: scouts(),
    queue: [] as string[],
    /** How many entries of `calls` have been taken in; -1 before the first look. */
    seen: -1,
    delivered: 0,
    pop: 0,
    newest: null as Ant | null,
    /** The one ant the pointer is holding still; the others walk round it. */
    held: null as Ant | null,
    pebbles: [] as Pebble[],
    w: 0,
  }).current

  /** Height of the trail at x: a lazy wave that swerves around every pebble sitting on it. */
  const baseY = (x: number, h: number) => h * 0.6 + Math.sin(x * 0.02) * h * 0.1
  const pathY = (x: number, h: number) => {
    let sum = 0
    let weight = 0
    for (const p of s.pebbles) {
      const near = Math.exp(-(((x - p.x) / 24) ** 2))
      sum += p.off * near
      weight += near * Math.min(1, Math.abs(p.off) / 4)
    }
    return clamp(baseY(x, h) + sum / Math.max(1, weight), 14, h - 8)
  }
  /** Pick the smallest swerve past each pebble that also misses the pebbles beside it. */
  const route = (h: number) => {
    const live = s.pebbles.filter((p) => !p.gone)
    for (const p of s.pebbles) {
      const base = baseY(p.x, h)
      const beside = live.filter((q) => Math.abs(q.x - p.x) < 34)
      let best = -1e9
      p.to = 0
      if (p.gone) continue
      for (const y of [base, ...beside.flatMap((q) => [q.y - 18, q.y + 18])]) {
        if (y < 14 || y > h - 8) continue
        let room = 18
        for (const q of beside) room = Math.min(room, Math.abs(q.y - y))
        const score = room * 100 - Math.abs(y - base)
        if (score > best) {
          best = score
          p.to = y - base
        }
      }
    }
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const nx = w - 32 // the nest entrance
    const ants = s.ants
    s.w = w
    ctx.clearRect(0, 0, w, h)

    route(h)
    for (let i = s.pebbles.length - 1; i >= 0; i--) {
      const p = s.pebbles[i]
      p.size = clamp(p.size + (reduced ? 1 : dt * 5) * (p.gone ? -1 : 1), 0, 1)
      p.off += (p.to - p.off) * (reduced ? 1 : 1 - Math.exp(-dt * 12))
      if (p.gone && !p.size && Math.abs(p.off) < 0.5) s.pebbles.splice(i, 1)
    }

    // the trail: a dotted scent line
    ctx.fillStyle = color
    ctx.globalAlpha = 0.25
    for (let x = 5; x < nx; x += 9) ctx.fillRect(x - 1, pathY(x, h) - 1, 2, 2)
    ctx.globalAlpha = 1

    ctx.fillStyle = nest
    for (const p of s.pebbles) {
      ctx.beginPath()
      ctx.ellipse(p.x, p.y, 6.5 * p.size, 4.5 * p.size, 0, 0, TAU)
      ctx.fill()
    }

    // the nest: a mound with a dark doorway and the count of crumbs inside
    const ny = pathY(nx, h)
    ctx.beginPath()
    ctx.ellipse(nx + 9, ny + 7, 21, 15, 0, Math.PI, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.5)'
    ctx.beginPath()
    ctx.ellipse(nx + 3, ny + 7, 5, 8, 0, Math.PI, TAU)
    ctx.fill()
    s.pop = Math.max(0, s.pop - dt * 4)
    ctx.fillStyle = crumb
    ctx.textAlign = 'center'
    ctx.font = `600 ${12 + s.pop * 5}px system-ui,sans-serif`
    ctx.fillText(`${s.delivered}`, nx + 12, ny - 14)
    ctx.fillRect(nx - 4 - s.pop * 2, ny - 22, 6, 6)

    // send out the next waiting call once the way in is clear
    while (s.queue.length) {
      let clear = !reduced && ants.length < MAX_ANTS
      for (const a of ants) if (a.crumb && a.x < 30 && a !== s.held) clear = false
      if (reduced || s.queue.length > MAX_ANTS) {
        s.queue.shift() // too many to show (or no motion): count it without the walk
        s.delivered++
      } else if (clear) {
        ants.push((s.newest = { x: -8, label: s.queue.shift()!, age: 0, dir: 1, crumb: true }))
      } else break
    }

    // the pointer holds one ant at a time, until it moves away from it
    const gapTo = (a: Ant) => Math.hypot(pointer.x - a.x, pointer.y - pathY(a.x, h))
    if (s.held && (!ants.includes(s.held) || gapTo(s.held) > 18)) s.held = null
    if (!s.held) for (const a of ants) if (a.crumb && gapTo(a) < 16) s.held = a
    const hover = s.held
    for (let i = ants.length - 1; i >= 0; i--) {
      const a = ants[i]
      // scouts keep off the trail, and everybody steps round an ant that is held
      const side = (a.crumb ? 0 : 7 * a.dir) + (hover && a !== hover ? 11 * clamp(2 - Math.abs(a.x - hover.x) / 14, 0, 1) : 0)
      if (!reduced && a !== hover) {
        a.x += (a.crumb ? 78 : 26) * a.dir * dt
        if (a.crumb) a.age += dt
        else if (a.x > nx - 24) a.dir = -1
        else if (a.x < 30) a.dir = 1
      }
      if (a.crumb && a.x >= nx) {
        ants.splice(i, 1)
        s.delivered++
        s.pop = 1
        continue
      }
      const y = pathY(a.x, h) + side
      const gait = Math.sin(a.x * 0.9) * 2
      ctx.save()
      ctx.translate(a.x, y)
      ctx.rotate(Math.atan2(pathY(a.x + 4 * a.dir, h) - pathY(a.x, h), 4 * a.dir))
      ctx.globalAlpha = a.crumb ? 1 : 0.55
      ctx.strokeStyle = ctx.fillStyle = color
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let k = -1; k <= 1; k++) {
        const sway = k ? -gait : gait
        ctx.moveTo(k * 2.5 + sway, -5)
        ctx.lineTo(k * 2.5, 0)
        ctx.lineTo(k * 2.5 - sway, 5)
      }
      if (!a.crumb) {
        ctx.moveTo(8.5, -3)
        ctx.lineTo(5, 0)
        ctx.lineTo(8.5, 3)
      }
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(-4.5, 0, 3.3, 2.4, 0, 0, TAU)
      ctx.ellipse(0, 0, 1.9, 1.5, 0, 0, TAU)
      ctx.ellipse(4, 0, 2.1, 1.9, 0, 0, TAU)
      ctx.fill()
      if (a.crumb) {
        ctx.fillStyle = crumb
        ctx.fillRect(5.5, -3, 6, 6)
      }
      ctx.restore()
    }

    // one label at a time: the ant under the pointer, else the newest call
    const who = hover ?? (ants.includes(s.newest!) ? s.newest : null)
    const text = who ? who.label : reduced ? calls[calls.length - 1] : ''
    if (text) {
      const cut = text.length > 34 ? text.slice(0, 33) + '…' : text
      const x = who ? who.x : 60
      ctx.font = '600 11px system-ui,sans-serif'
      const half = ctx.measureText(cut).width / 2 + 4
      ctx.globalAlpha = who && who !== hover ? clamp(who.age * 4, 0, 1) : 1
      ctx.fillStyle = color
      ctx.fillText(cut, clamp(x, half, Math.max(half, nx - 14 - half)), pathY(x, h) - 13)
      ctx.globalAlpha = 1
    }
    return !reduced
  }

  const { ref, wake } = useAnticCanvas(draw, enabled && !done)

  // Take in new calls. What was already there on arrival is counted, not walked.
  useEffect(() => {
    const n = calls.length
    if (n < s.seen || done) {
      // a new run
      s.ants = scouts()
      s.queue = []
      s.delivered = s.pop = 0
      s.seen = done ? -1 : 0
    }
    if (done) return
    if (s.seen < 0) s.delivered = s.seen = n
    for (let i = s.seen; i < n; i++) s.queue.push(calls[i])
    s.seen = n
    wake()
  })

  if (done) return <>{children}</>

  const drop = (x: number, y: number) => {
    if (x > s.w - 62) return // the nest keeps its doorstep clear
    const live = s.pebbles.filter((p) => !p.gone)
    const at = live.find((p) => Math.hypot(p.x - x, p.y - y) < 10)
    if (at) at.gone = true // a click on a pebble picks it up again
    else {
      if (live.length >= MAX_PEBBLES) live[0].gone = true
      s.pebbles.push({ x, y, size: 0, gone: false, off: 0, to: 0 })
    }
    wake()
  }
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button) return
    const r = e.currentTarget.getBoundingClientRect()
    drop(e.clientX - r.left, e.clientY - r.top)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    const x = rand(50, Math.max(60, s.w - 80))
    drop(x, height * 0.6 + Math.sin(x * 0.02) * height * 0.1)
  }

  const now = calls.length ? calls[calls.length - 1] : label
  return (
    <div className={className} style={style} data-antic="">
      <span role="status" style={enabled ? HIDDEN : undefined}>
        {now}
      </span>
      {enabled && (
        <AnticHost canvasRef={ref}>
          <div
            role="button"
            tabIndex={0}
            aria-label="Drop a pebble on the ant trail"
            onPointerDown={onPointerDown}
            onKeyDown={onKeyDown}
            style={{ height, cursor: 'pointer', borderRadius: 8, outlineOffset: 2, userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
          />
        </AnticHost>
      )}
    </div>
  )
}
