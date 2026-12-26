import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface UnreadBadgePopProps extends AnticProps {
  /** The nav item that carries the badge. */
  children: ReactNode
  /** Unread count. The bubble swells as it goes down and pops at 0. */
  count?: number
  /** Size of the bubble just before it pops, in px. Default 74. */
  size?: number
  /** Colours that swim in the soap film. */
  colors?: string[]
  /** Colour of the number. Default `"#ffffff"`. */
  color?: string
  /** Drops thrown by the pop. Default 30. */
  drops?: number
  /** Called when the bubble is clicked and pops: mark everything as read here. */
  onPop?: () => void
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Where it will land. */
  floor: number
  /** Seconds since it landed, or -1 in the air. */
  wet: number
  color: string
}

const COLORS = ['#7ef9ff', '#ff8ae2', '#ffe98a', '#8f9bff']
const SMALL = 13 // radius of a full badge
const TOP = 80
const SIDE = 90
const FOOT = 260
const { abs, cos, exp, hypot, max, min, sin } = Math

/**
 * An unread badge that is a soap bubble. It swells as the count goes down,
 * pops at zero, and the drops splash onto the items below. Or pop it yourself.
 */
export function UnreadBadgePop({
  children,
  count = 0,
  size = 74,
  colors = COLORS,
  color = '#ffffff',
  drops = 30,
  onPop,
  className,
  style,
  ...schedule
}: UnreadBadgePopProps) {
  const enabled = useEnabled(schedule)
  const host = useRef<HTMLDivElement | null>(null)
  const hit = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    r: 0,
    vr: 0,
    peak: 1,
    n: 0, // number on show
    dx: 0, // pushed off its spot
    dy: 0,
    vx: 0,
    vy: 0,
    turn: 0, // the colours swim round
    broken: -1, // seconds since the film broke
    bx: 0,
    by: 0,
    br: 0,
    clicked: false,
    drops: [] as Drop[],
  }).current

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const full = size / 2
    const swell = s.peak > 1 ? 1 - (count - 1) / (s.peak - 1) : 1
    const goal = count > 0 ? lerp(SMALL, full, clamp(swell, 0, 1)) : 0
    const cx = w - SIDE - 24 + s.dx
    // a big bubble floats up a little
    const cy = TOP + (h - TOP - FOOT) / 2 - max(0, s.r - SMALL) * 0.35 + s.dy

    if ((s.clicked || (!count && s.n)) && s.broken < 0) {
      s.broken = 0
      s.bx = cx
      s.by = cy
      s.br = max(s.r, SMALL)
      if (!reduced) splash(canvas, cx, cy)
      s.r = s.vr = s.dx = s.dy = 0
    }
    if (s.broken >= 0) {
      s.broken += dt
      // a click that changed nothing: a new bubble grows after a while
      if (s.broken > (s.clicked && count ? 1.3 : 0.3) || reduced) {
        s.broken = -1
        s.clicked = false
      }
    }
    s.n = count
    if (count > s.peak) s.peak = count
    if (!count) s.peak = 1

    const shown = s.broken < 0 && count > 0
    let busy = s.broken >= 0
    if (shown) {
      if (reduced) s.r = goal
      s.vr += ((goal - s.r) * 170 - s.vr * 13) * dt
      s.r = max(0, s.r + s.vr * dt)
      const d = hypot(pointer.x - cx, pointer.y - cy)
      if (pointer.inside && d < s.r + 14 && !reduced) {
        s.vx += clamp(pointer.vx, -900, 900) * dt * 5
        s.vy += clamp(pointer.vy, -900, 900) * dt * 5
      }
      s.vx += (-s.dx * 110 - s.vx * 6) * dt
      s.vy += (-s.dy * 110 - s.vy * 6) * dt
      s.dx = reduced ? 0 : clamp(s.dx + s.vx * dt, -26, 26)
      s.dy = reduced ? 0 : clamp(s.dy + s.vy * dt, -26, 26)
      // the last one: stretched to bursting, it trembles until someone deals with it
      const edgy = count === 1 && s.peak > 1 && !reduced
      busy ||= edgy || abs(goal - s.r) + abs(s.vr) > 0.05 || abs(s.vx) + abs(s.vy) + abs(s.dx) + abs(s.dy) > 0.1
      s.turn += dt * (0.5 + hypot(s.vx, s.vy) * 0.01)
      if (s.r > 1) {
        const quiver = edgy ? sin(t * 13) * 0.035 : 0
        const squeeze = clamp(s.vx * 0.0012, -0.18, 0.18) + clamp(s.vr * 0.004, -0.2, 0.2) + quiver
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(1 + squeeze, 1 - squeeze)
        film(ctx, s.r)
        ctx.restore()
        ctx.fillStyle = color
        ctx.font = `800 ${Math.round(clamp(s.r * 0.62, 12, 30))}px system-ui,sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.shadowColor = 'rgba(0,0,0,.6)'
        ctx.shadowBlur = 4
        ctx.fillText(count > 99 ? '99+' : `${count}`, cx, cy + 1)
        ctx.shadowBlur = 0
      }
    } else if (s.broken >= 0 && s.broken < 0.3) {
      // the film tears into arcs that fly outwards
      const u = s.broken / 0.3
      ctx.globalAlpha = 1 - u
      ctx.lineCap = 'round'
      ctx.lineWidth = 3 * (1 - u) + 0.5
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + 0.2
        ctx.strokeStyle = colors[i % colors.length] || color
        ctx.beginPath()
        ctx.arc(s.bx, s.by, s.br * (1 + u * 0.75), a, a + 0.5 * (1 - u))
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    for (let i = s.drops.length - 1; i >= 0; i--) {
      const p = s.drops[i]
      if (p.wet < 0) {
        p.vy += 1100 * dt
        p.vx *= exp(-dt * 1.2)
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.vy > 0 && p.y >= p.floor) {
          p.y = p.floor
          p.wet = 0
        }
      } else p.wet += dt
      if (p.wet > 1.8 || p.y > h) {
        s.drops.splice(i, 1)
        continue
      }
      ctx.fillStyle = p.color
      ctx.beginPath()
      if (p.wet < 0) {
        const v = min(1, abs(p.vy) / 500)
        ctx.globalAlpha = 0.95
        ctx.ellipse(p.x, p.y, p.r * (1 - v * 0.3), p.r * (1 + v * 0.7), -clamp(p.vx * 0.001, -0.5, 0.5), 0, 7)
      } else {
        // it flattens as it hits, then the bead runs down and leaves a thin wet streak
        const flat = exp(-p.wet * 9)
        const run = p.r * 5 * (1 - exp(-p.wet * 1.8))
        ctx.globalAlpha = 0.85 * clamp((1.8 - p.wet) * 1.2, 0, 1)
        ctx.ellipse(p.x, p.y + run, p.r * (0.9 + flat), p.r * (1.1 - flat * 0.5), 0, 0, 7)
        ctx.moveTo(p.x, p.y - p.r * 0.5)
        ctx.lineTo(p.x + p.r * 0.62, p.y + run)
        ctx.lineTo(p.x - p.r * 0.62, p.y + run)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1

    const el = hit.current
    if (el) {
      const r = max(s.r + 5, 16)
      el.style.display = shown ? '' : 'none'
      el.style.width = el.style.height = `${r * 2}px`
      el.style.transform = `translate(${cx - SIDE - r}px,${cy - TOP - r}px)`
    }
    return reduced ? false : busy || s.drops.length > 0
  }

  /** Each drop picks one of the items after this one and lands somewhere on it. */
  const splash = (canvas: HTMLCanvasElement, x: number, y: number) => {
    const c = canvas.getBoundingClientRect()
    const below: DOMRect[] = []
    for (let el = host.current?.nextElementSibling; el && below.length < 5; el = el.nextElementSibling) below.push(el.getBoundingClientRect())
    const n = Math.round(drops * clamp(s.br / (size / 2), 0.4, 1))
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.283)
      const v = rand(80, 330)
      const vy = sin(a) * v - 130
      const y0 = y + sin(a) * s.br * 0.8
      const b = below[(Math.random() * below.length) | 0]
      const floor = b ? b.top - c.top + rand(0.2, 0.7) * b.height : 1e4
      // seconds until it gets there, so it can be aimed to land on the item
      const fall = (Math.sqrt(vy * vy + 2200 * max(1, floor - y0)) - vy) / 1100
      s.drops.push({
        x: x + cos(a) * s.br * 0.8, y: y0,
        vx: b ? ((b.left - c.left + rand(0.08, 0.95) ** 0.5 * b.width - x) / fall) * (1 + fall * 0.6) : cos(a) * v, vy, r: rand(2, 5),
        floor, wet: -1, color: colors[i % colors.length] || color,
      })
    }
  }

  /** Clear in the middle, rainbow at the rim, with two reflections. */
  const film = (ctx: CanvasRenderingContext2D, r: number) => {
    const list = colors.length ? colors : COLORS
    const c = ctx.createConicGradient(s.turn, 0, 0)
    for (let i = 0; i <= list.length; i++) c.addColorStop(i / list.length, list[i % list.length])
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, 7)
    ctx.fillStyle = 'rgba(70,90,160,.55)'
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = c
    for (const [k, a] of [[0.95, 0.22], [0.55, 0.3], [0.22, 0.9]]) {
      ctx.globalAlpha = a
      ctx.lineWidth = r * k
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, 7)
      ctx.stroke()
    }
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,.9)'
    ctx.beginPath()
    ctx.ellipse(-r * 0.46, -r * 0.52, r * 0.24, r * 0.12, -0.75, 0, 7)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.6)'
    ctx.lineWidth = max(1, r * 0.06)
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.76, 0.5, 1.25)
    ctx.stroke()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  useEffect(wake, [count])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[TOP, SIDE, FOOT, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={hit}
          type="button"
          aria-label={`Mark ${count} as read`}
          onClick={() => {
            if (s.broken >= 0 || !count) return
            s.clicked = true
            wake()
            onPop?.()
          }}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            padding: 0,
            border: 0,
            borderRadius: '50%',
            background: 'none',
            cursor: 'pointer',
            touchAction: 'manipulation',
            zIndex: 2,
          }}
        />
      )}
    </AnticHost>
  )
}
