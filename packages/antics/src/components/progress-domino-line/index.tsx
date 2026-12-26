import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ProgressDominoLineProps extends AnticProps {
  /** Real progress, 0 to 1. At 1 `children` show instead. */
  value: number
  children?: ReactNode
  /** How many dominoes, 4 to 30. Default 14. */
  count?: number
  /** Height of a domino in px. Default 66. */
  height?: number
  /** Colours of the fallen dominoes, spread along the line. */
  colors?: readonly string[]
  /** Colour of the dominoes still standing. */
  standColor?: string
  pipColor?: string
  /** Seconds before dominoes you knocked over stand up again. Default 0.9. */
  hold?: number
  /** Accessible name of the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Domino {
  /** Lean in radians: positive to the right. */
  a: number
  v: number
  /** Knocked over by hand, to the left (-1) or right (1). */
  tip: number
  /** 0 to 1: how much of its colour has come in. */
  lit: number
}

const UP = 70 // canvas reach above, for the final leap
const PIPS = ['', '4', '28', '248', '0268', '02468', '013568'] // cells of a 3 by 3 grid
const { abs, sin, cos, min, max, asin, sign } = Math

const COLORS = ['#ff5d73', '#ff9f43', '#ffd23f', '#4cd08a', '#3db8ff', '#9b7bff']

interface LoaderProps {
  draw: (frame: Frame, out: number) => boolean
  /** A press at canvas x, y. Return true if it landed on the toy. */
  press: (x: number, y: number) => boolean
  /** Arrow keys give -1 or 1, Space and Enter 0. */
  poke: (dir: number) => void
  done: boolean
  /** Seconds the canvas plays on over the finished content. */
  tail: number
  play: boolean
  w: number | string
  h: number
  /** Canvas reach past the box: top, right, bottom, left. */
  bleed: [number, number, number, number]
  label: string
  value?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/** The box and canvas of the loader. `children` replace it in the very render `done` is set; the ending plays over them. */
function Loader({ draw, press, poke, done, tail, play, w, h, bleed, label, value, className, style, children }: LoaderProps) {
  const [t, r, b, l] = bleed
  const host = useRef<HTMLDivElement | null>(null)
  const [gone, setGone] = useState(done)
  const live = !done || !gone
  const out = useRef(0)
  const { ref, wake } = useAnticCanvas((f) => {
    out.current = done ? out.current + f.dt : 0
    f.ctx.clearRect(0, 0, f.w, f.h)
    if (done && (f.reduced || out.current > tail)) {
      setGone(true)
      return false
    }
    return draw(f, out.current)
  }, live)
  useEffect(() => {
    if (!done) setGone(false)
  }, [done])

  const latest = useRef(press)
  latest.current = press
  const on = play && !done
  useEffect(() => {
    const el = host.current
    if (!el || !on) return
    let mine = false
    const down = (e: PointerEvent) => {
      const box = ref.current!.getBoundingClientRect()
      mine = !e.button && latest.current(e.clientX - box.left, e.clientY - box.top)
      if (mine) wake()
    }
    // only a press on the toy itself keeps the page from scrolling
    const touch = (e: TouchEvent) => mine && e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('touchstart', touch, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('touchstart', touch)
    }
  }, [on])

  const wide = typeof w === 'string'
  const loading = !done && {
    role: 'progressbar',
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': value === undefined ? undefined : Math.round(value * 100),
    tabIndex: play ? 0 : undefined,
    onKeyDown: (e: KeyboardEvent) => {
      const dir = { ArrowLeft: -1, ArrowRight: 1, ' ': 0, Enter: 0 }[e.key]
      if (!on || dir === undefined) return
      e.preventDefault()
      poke(dir)
      wake()
    },
  }
  return (
    <div
      ref={host}
      data-antic=""
      className={className}
      {...loading}
      style={{
        position: 'relative',
        display: wide ? 'block' : 'inline-block',
        verticalAlign: 'middle',
        ...(!done && { width: w, height: h, userSelect: 'none', WebkitUserSelect: 'none' }),
        ...style,
      }}
    >
      {done && children}
      {live && (
        <canvas
          ref={ref}
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: `calc(50% - ${h / 2 + t}px)`,
            left: wide ? -l : `calc(50% - ${(w as number) / 2 + l}px)`,
            width: wide ? `calc(100% + ${l + r}px)` : (w as number) + l + r,
            height: h + t + b,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}
    </div>
  )
}

/**
 * A progress bar of dominoes. One falls for every share of real progress; the
 * rest can be knocked over for fun, but pick themselves up again.
 */
export function ProgressDominoLine({
  value,
  children,
  count = 14,
  height = 66,
  colors = COLORS,
  standColor = '#f4f1ea',
  pipColor = '#2a2d3a',
  hold = 0.9,
  label = 'Loading',
  className,
  style,
  ...schedule
}: ProgressDominoLineProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const done = v >= 1
  const n = clamp(Math.round(count), 4, 30)
  const s = useRef({ line: [] as Domino[], calm: 0, px: 0, py: 0, w: 1, tap: -1, side: 1 }).current
  const fallen = Math.floor(v * n + 1e-6)

  /** On a narrow page the dominoes shrink, so that there is still room to fall. */
  const size = (w: number) => min(height, (w / n) * 2.5)

  const draw = ({ ctx, w, dt, pointer, reduced }: Frame, out: number) => {
    const { line } = s
    s.w = w
    const tall = size(w)
    line.length = min(line.length, n)
    const gap = max(5, (w - tall * 1.1) / (n - 0.6)) // room for the last one to lie down
    const thick = min(gap * 0.36, tall * 0.2)
    const rest = asin(min(0.95, (gap - thick) / tall)) // leaning on a neighbour that stands
    const low = Math.PI / 2 - asin(min(0.7, thick / gap)) // lying on a neighbour that is down
    while (line.length < n) line.push({ a: 0, v: 0, tip: 0, lit: 0 })
    const base = UP + height + 14
    const X = (i: number) => 6 + thick + i * gap
    let busy = done

    /* push: swiping through, or a tap */
    const knock = (i: number, dir: number, power: number) => {
      const d = line[i]
      if (!d || i < fallen || d.tip) return
      if (power > 260) {
        d.tip = dir
        d.v = dir * clamp(power / 150, 3, 9)
        s.calm = 0
      } else d.v += (dir * power) / 90
    }
    if (enabled && !done && !reduced) {
      if (s.tap >= 0) knock(s.tap, s.side, 500)
      else if (pointer.inside && s.px > -1e3 && pointer.y > base - tall - 6 && pointer.y < base + 4) {
        const dir = sign(pointer.x - s.px)
        for (let i = 0; i < n; i++) {
          const x = X(i) - thick / 2
          if ((s.px - x) * (pointer.x - x) <= 0 && dir) knock(i, dir, abs(pointer.vx))
        }
      }
    }
    s.tap = -1
    s.px = pointer.x
    s.py = pointer.y

    /* fall, lean, stand up */
    if (reduced) {
      line.reduceRight((next, d, i) => {
        d.a = i < fallen ? (i === n - 1 ? Math.PI / 2 : rest + (low - rest) * min(1, next / low)) : 0
        d.lit = i < fallen ? 1 : 0
        d.v = d.tip = 0
        return d.a
      }, 0)
    } else {
      let tipped = 0
      let still = true
      for (let k = 0; k < 4; k++) {
        const q = dt / 4
        for (let i = 0; i < n; i++) {
          const d = line[i]
          const down = i < fallen
          if (down) d.tip = 0
          const dir = down ? 1 : d.tip
          if (dir) {
            if (d.a * dir < 0.06 && d.v * dir < 1.6) d.v = dir * 1.6
            d.v += dir * 26 * max(0.12, sin(abs(d.a))) * q
            d.a += d.v * q
            const next = line[i + dir]
            const free = !next
            const flat = free ? Math.PI / 2 : rest + (low - rest) * clamp((next.a * dir) / low, 0, 1)
            if (d.a * dir >= flat) {
              const hit = abs(d.v)
              d.a = dir * flat
              d.v = free && hit > 2 ? -d.v * 0.22 : 0
              if (hit > 0.6 && next && !next.tip && i + dir >= fallen && abs(next.a) < rest) {
                // one you pushed takes its neighbour along; one that fell by itself only bumps it
                if (down) next.v += min(1.6, hit * 0.25)
                else {
                  next.tip = dir
                  next.v = dir * clamp(hit * 0.8, 2.4, 9)
                }
              }
            }
            if (!down) {
              tipped++
              if (abs(d.v) > 0.3 && d.a * dir < flat - 0.02) still = false
            }
          } else {
            d.v += (-d.a * 190 - d.v * 7) * q
            d.a = clamp(d.a + d.v * q, -rest, rest)
          }
          d.lit = clamp(d.lit + (down ? 5 : -5) * q, 0, 1)
        }
      }
      if (tipped) {
        busy = true
        s.calm = still ? s.calm + dt : 0
        // stand up again, last to fall first
        if (s.calm > hold) {
          const i = line.reduce((last, d, k) => (d.tip > 0 || (d.tip && last < 0) ? k : last), -1)
          line[i].v = -line[i].tip * 9
          line[i].tip = 0
          s.calm = hold - 0.055
        }
      }
      line.forEach((d, i) => {
        if (abs(d.v) > 0.03 || (i < fallen && d.lit < 1) || (i >= fallen && !d.tip && abs(d.a) > 0.004)) busy = true
      })
    }

    /* paint */
    const dx = min(gap * 0.42, tall * 0.3)
    const dy = -dx * 0.5
    const quad = (p: number[]) => {
      ctx.beginPath()
      for (let i = 0; i < 8; i += 2) ctx.lineTo(p[i], p[i + 1])
      ctx.closePath()
    }
    ctx.lineJoin = 'round'
    ctx.globalAlpha = done ? max(0, 1 - out * 1.6) : 1
    ctx.strokeStyle = 'rgba(130,145,175,.45)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, base + 1)
    ctx.lineTo(w, base + 1)
    ctx.stroke()
    line.forEach((d, i) => {
      ctx.save()
      const leap = done ? max(0, out - (i / n) * 0.3 - 0.14) : 0
      // it turns on the bottom corner it is falling over
      const px = X(i) - (d.a < 0 ? thick : 0)
      ctx.translate(px + leap * 60, base - leap * 520 + leap * leap * 760)
      const a = d.a + leap * 6
      ctx.globalAlpha = done ? clamp(2.3 - leap * 4, 0, 1) : 1
      const c = cos(a)
      const t = sin(a)
      const x0 = d.a < 0 ? 0 : -thick
      const P = (x: number, y: number): [number, number] => [x * c - y * t, x * t + y * c]
      const corners = [P(x0, 0), P(x0, -tall), P(x0 + thick, -tall), P(x0 + thick, 0)]
      if (!done) {
        ctx.fillStyle = 'rgba(0,0,0,.22)'
        ctx.beginPath()
        ctx.ellipse(x0 + thick / 2 + dx / 2 + sin(max(0, a)) * tall * 0.5, 1, thick + sin(abs(a)) * tall * 0.45, 3, 0, 0, TAU)
        ctx.fill()
      }
      const hue = colors[Math.floor((i / n) * colors.length)] || COLORS[0]
      const face = (shade: string) => {
        ctx.fillStyle = standColor
        ctx.fill()
        ctx.save()
        ctx.globalAlpha *= d.lit
        ctx.fillStyle = hue
        ctx.fill()
        ctx.restore()
        ctx.fillStyle = shade
        ctx.fill()
        ctx.strokeStyle = 'rgba(20,20,40,.35)'
        ctx.lineWidth = 1
        ctx.stroke()
      }
      for (let e = 0; e < 4; e++) {
        // the sides that face us: left, top, right, bottom
        const [ax, ay] = corners[e]
        const [bx, by] = corners[(e + 1) % 4]
        if ((bx - ax) * dy - (by - ay) * dx >= 0) continue
        quad([ax, ay, bx, by, bx + dx, by + dy, ax + dx, ay + dy])
        face(e === 1 ? 'rgba(255,255,255,.35)' : 'rgba(30,30,70,.22)')
        if (e % 2) continue
        // pips, slanted with the face: two halves and a line between
        ctx.fillStyle = pipColor
        ctx.beginPath()
        for (const half of [0, 1]) {
          const cells = PIPS[1 + ((i * (half ? 5 : 1) + half * 2) % 6)]
          for (const cell of cells) {
            const u = 0.22 + (+cell % 3) * 0.28
            const k = half * 0.5 + 0.11 + ((+cell / 3) | 0) * 0.14
            const x = ax + (bx - ax) * k + dx * u
            const y = ay + (by - ay) * k + dy * u
            ctx.moveTo(x + 2, y)
            ctx.ellipse(x, y, max(0.8, dx * 0.085), max(1.1, tall * 0.034), a, 0, TAU)
          }
        }
        ctx.fill()
        ctx.strokeStyle = pipColor
        ctx.beginPath()
        ctx.moveTo((ax + bx) / 2 + dx * 0.1, (ay + by) / 2 + dy * 0.1)
        ctx.lineTo((ax + bx) / 2 + dx * 0.9, (ay + by) / 2 + dy * 0.9)
        ctx.stroke()
      }
      quad(corners.flat())
      const g = ctx.createLinearGradient(...corners[1], ...corners[2])
      g.addColorStop(0, 'rgba(255,255,255,.3)')
      g.addColorStop(1, 'rgba(0,0,20,.12)')
      ctx.fillStyle = g
      face('rgba(255,255,255,.12)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.restore()
    })
    return !reduced && busy
  }

  const press = (x: number, y: number) => {
    const gap = max(5, (s.w - size(s.w) * 1.1) / (n - 0.6))
    const base = UP + height + 14
    if (y < base - size(s.w) - 14 || y > base + 10) return false
    const i = Math.round((x - 6 - gap * 0.15) / gap)
    if (i < fallen || i >= n) return false
    s.tap = i
    // tap the right half to push it left, anywhere else to push it right
    s.side = (x - 6 - gap * 0.15) / gap - i > 0.12 ? -1 : 1
    return true
  }
  const poke = (dir: number) => {
    s.tap = dir < 0 ? n - 1 : fallen
    s.side = dir < 0 ? -1 : 1
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={1.05}
      play={enabled}
      w="100%"
      h={height + 26}
      bleed={[UP, 0, 10, 0]}
      label={label}
      value={v}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
