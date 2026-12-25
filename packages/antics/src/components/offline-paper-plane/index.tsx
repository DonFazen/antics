import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import {
  AnticHost,
  TAU,
  clamp,
  prefersReducedMotion,
  rand,
  useAnticCanvas,
  useEnabled,
  useReducedMotion,
  type AnticProps,
  type Frame,
} from '../../core'

export interface OfflinePaperPlaneProps extends AnticProps {
  /** The offline banner or card. The plane rests on its top edge. Always stays usable. */
  children: ReactNode
  /** Connection state. Leave undefined to follow the browser's online/offline events. */
  online?: boolean
  /** Called when the plane reaches its target after the connection returns. Retry the request here. */
  onArrive?: () => void
  /** Height of the sky above the banner, in px. Default 150. */
  height?: number
  /** Plane colour. Default white. */
  color?: string
  /** Updrafts, score and hint colour. Default a mid blue that reads on dark and light. */
  accent?: string
  /** Hint drawn while the plane waits. Also the game area's accessible label. */
  hint?: string
  className?: string
  style?: CSSProperties
}

const GONE = -1
const IDLE = 0
const FLY = 1
const LAND = 2
const HOME = 3

const GRAVITY = 400 // trades height for speed, px/s²
const DRAG = 0.0024 // times speed squared
const SINK = 12 // paper is not a great wing, px/s
const TRAIL = 24
const MAX_DRAFTS = 8

/**
 * A one-button glider for the offline banner. Hold to pull the nose up (height
 * costs speed, and a slow plane stalls), let go to dive and speed up, and ride
 * the updrafts to stay airborne. When the connection returns the plane flies
 * into the element marked `data-plane-target` and the sky folds away.
 */
export function OfflinePaperPlane({
  children,
  online,
  onArrive,
  height = 150,
  color = '#fff',
  accent = '#5eb0ef',
  hint = 'Hold Space or press to fly',
  className,
  style,
  ...schedule
}: OfflinePaperPlaneProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const [net, setNet] = useState(true)
  const [open, setOpen] = useState(false)
  const s = useRef({
    sky: null as HTMLDivElement | null,
    phase: GONE,
    y: 0,
    a: 0, // pitch, radians, nose up is positive
    v: 0, // air speed, px/s
    up: 0, // rising air under the plane, px/s
    hold: false,
    stall: false,
    dist: 0,
    bonus: 0,
    last: 0,
    best: 0,
    edge: 0, // screen x where the next updraft will be placed
    drafts: [] as { x: number; w: number }[],
    dots: [] as { x: number; y: number }[],
    trail: Array.from({ length: TRAIL }, () => ({ x: -99, y: 0 })),
    head: 0,
    tick: 0,
    pop: { x: 0, y: 0, age: 9 },
    u: 0, // progress of the flight home
    hx: 0,
    hy: 0,
    tx: 0,
    ty: 0,
  }).current

  /** The draft is delivered: once per reconnect, whoever gets here first. */
  const arrive = () => {
    if (s.phase !== HOME) return
    s.phase = GONE
    setOpen(false)
    onArrive?.()
  }

  const draw = ({ ctx, w, h, dt, t, reduced: still }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const ground = s.sky ? s.sky.offsetHeight : 0
    if (s.phase < 0 || ground < 24) return false
    const px = w * 0.28
    const rest = ground - 8
    if (still) {
      drawPlane(ctx, px, rest, 0, 1, color)
      return false
    }
    if (s.phase === IDLE) s.y = rest
    let x = px
    let y = s.y
    let move = 0
    let fade = 0

    if (s.phase === FLY) {
      // A slow plane drops its nose until it has picked up speed again.
      if (s.v < 80) s.stall = true
      else if (s.v > 125) s.stall = false
      let want = s.stall ? -0.75 : s.hold ? 0.5 : -0.15
      if (s.y < 18 && want > 0) want = 0
      s.a += clamp(want - s.a, -2.6 * dt, 2.6 * dt)
      s.v = Math.max(50, s.v - (GRAVITY * Math.sin(s.a) + DRAG * s.v * s.v) * dt)
      let lift = 0
      for (const d of s.drafts) if (Math.abs(d.x - px) < d.w / 2) lift = 105
      s.up += (lift - s.up) * Math.min(1, 3 * dt)
      s.y = Math.max(12, s.y + (SINK + (s.stall ? 25 : 0) - s.up - s.v * Math.sin(s.a)) * dt)
      move = s.v * Math.cos(s.a) * dt
      s.dist += move
      fade = 1
      if (s.y >= rest) {
        s.y = rest
        s.phase = LAND
        s.last = ((s.dist / 12) | 0) + s.bonus
        s.best = Math.max(s.best, s.last)
      }
      y = s.y
      for (let i = s.dots.length - 1; i >= 0; i--) {
        const d = s.dots[i]
        if (Math.abs(d.x - px) < 15 && Math.abs(d.y - y) < 15) {
          s.pop.x = d.x
          s.pop.y = d.y
          s.pop.age = 0
          s.dots.splice(i, 1)
          s.bonus += 10
          s.v += 25
        }
      }
    } else if (s.phase === LAND) {
      // Skid to a stop on the banner.
      s.a -= s.a * Math.min(1, 10 * dt)
      s.v *= Math.exp(-3.5 * dt)
      move = s.v * dt
      fade = Math.min(1, s.v / 90)
      if (s.v < 6) s.phase = IDLE
    } else if (s.phase === HOME) {
      // Connection is back: one smooth arc into the target.
      s.u = Math.min(1, s.u + dt / 0.9)
      if (s.u >= 1) {
        arrive()
        return false
      }
      const e = s.u * s.u * (3 - 2 * s.u)
      const q = 1 - e
      const cx = (s.hx + s.tx) / 2
      const cy = Math.min(s.hy, s.ty) - 70
      x = q * q * s.hx + 2 * q * e * cx + e * e * s.tx
      y = q * q * s.hy + 2 * q * e * cy + e * e * s.ty
      s.a = -Math.atan2(q * (cy - s.hy) + e * (s.ty - cy), q * (cx - s.hx) + e * (s.tx - cx))
      fade = q
    }

    /* the world scrolls past the plane */
    if (move) {
      s.edge -= move
      s.pop.x -= move
      for (const d of s.drafts) d.x -= move
      for (const d of s.dots) d.x -= move
      for (const p of s.trail) p.x -= move
      if (s.drafts[0] && s.drafts[0].x < -60) s.drafts.shift()
      if (s.dots[0] && s.dots[0].x < -20) s.dots.shift()
    }
    while (s.phase === FLY && s.edge < w + 60 && s.drafts.length < MAX_DRAFTS) {
      const gap = 230 + Math.min(s.dist / 20, 280) + rand(0, 90)
      s.drafts.push({ x: s.edge, w: rand(64, 92) })
      s.dots.push({ x: s.edge + gap * rand(0.35, 0.65), y: rand(22, ground - 40) })
      s.edge += gap
    }

    /* updrafts: a faint column with chevrons rising through it */
    ctx.fillStyle = ctx.strokeStyle = accent
    ctx.lineWidth = 1.5
    ctx.lineJoin = ctx.lineCap = 'round'
    if (fade > 0.01) {
      for (const d of s.drafts) {
        ctx.globalAlpha = 0.07 * fade
        ctx.fillRect(d.x - d.w / 2, 0, d.w, ground)
        for (let k = 0; k < 4; k++) {
          const cy = ground - ((t * 50 + (k * ground) / 4) % ground)
          ctx.globalAlpha = 0.6 * fade * Math.sin((Math.PI * cy) / ground)
          ctx.beginPath()
          ctx.moveTo(d.x - 8, cy + 4)
          ctx.lineTo(d.x, cy - 3)
          ctx.lineTo(d.x + 8, cy + 4)
          ctx.stroke()
        }
      }
      /* signal dots: worth a few metres and a push */
      ctx.fillStyle = ctx.strokeStyle = '#ffc857'
      for (const d of s.dots) {
        ctx.globalAlpha = fade
        ctx.beginPath()
        ctx.arc(d.x, d.y, 3.5, 0, TAU)
        ctx.fill()
        ctx.globalAlpha = 0.45 * fade
        ctx.beginPath()
        ctx.arc(d.x, d.y, 7 + Math.sin(t * 5 + d.y), 0, TAU)
        ctx.stroke()
      }
    }
    ctx.font = '600 12px system-ui, sans-serif'
    if (s.pop.age < 0.7 && s.phase !== IDLE) {
      s.pop.age += dt
      ctx.globalAlpha = 1 - s.pop.age / 0.7
      ctx.textAlign = 'center'
      ctx.fillText('+10', s.pop.x, s.pop.y - 8 - s.pop.age * 34)
    }

    /* dotted trail */
    if (s.phase !== IDLE && (s.tick += dt) > 0.045) {
      s.tick = 0
      s.head = (s.head + 1) % TRAIL
      const p = s.trail[s.head]
      p.x = x - 11 * Math.cos(s.a)
      p.y = y + 11 * Math.sin(s.a)
    }
    ctx.fillStyle = color
    for (let j = 0; j < TRAIL; j++) {
      const p = s.trail[(s.head - j + TRAIL) % TRAIL]
      ctx.globalAlpha = 0.5 * (1 - j / TRAIL)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.3, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    drawPlane(ctx, x, y, s.a, s.phase === HOME ? 1 - 0.5 * s.u : 1, color)

    /* score and hint */
    ctx.fillStyle = accent
    if (s.phase === IDLE) {
      ctx.textAlign = 'center'
      ctx.globalAlpha = 0.9
      ctx.fillText(hint, w / 2, ground * 0.5)
      if (s.best) ctx.fillText(`${s.last} m  ·  best ${s.best} m`, w / 2, ground * 0.5 - 20)
    } else if (s.phase !== HOME) {
      ctx.textAlign = 'left'
      ctx.fillText(`${s.phase === FLY ? ((s.dist / 12) | 0) + s.bonus : s.last} m`, 10, 18)
    }
    ctx.globalAlpha = 1
    return s.phase !== IDLE
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)
  const arriveRef = useRef(arrive)
  arriveRef.current = arrive

  // Follow the browser unless the app tells us the connection state itself.
  useEffect(() => {
    const sync = () => setNet(navigator.onLine)
    sync()
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  const up = online ?? net

  useEffect(() => {
    if (!enabled) {
      s.phase = GONE
      setOpen(false)
    } else if (!up) {
      if (s.phase < 0 || s.phase === HOME) {
        s.phase = IDLE
        s.hold = false
        s.a = 0
        s.drafts.length = s.dots.length = 0
        for (const p of s.trail) p.x = -99
      }
      setOpen(true)
      wake()
    } else if (s.phase >= 0 && s.phase !== HOME) {
      const canvas = ref.current
      if (!canvas || prefersReducedMotion()) {
        s.phase = GONE
        setOpen(false)
        onArrive?.()
        return
      }
      const r = canvas.getBoundingClientRect()
      const b = canvas.parentElement?.querySelector('[data-plane-target]')?.getBoundingClientRect()
      s.hx = r.width * 0.28
      s.hy = s.y
      s.tx = b ? b.left + b.width / 2 - r.left : r.width - 30
      s.ty = b ? b.top + b.height / 2 - r.top : (r.height + (s.sky ? s.sky.offsetHeight : 0)) / 2
      s.u = 0
      s.phase = HOME
      wake()
      // Frames stop in a hidden tab or off screen; the retry must not wait for them.
      const id = setTimeout(() => arriveRef.current(), 1400)
      return () => clearTimeout(id)
    }
  }, [up, enabled])

  const press = (on: boolean) => {
    if (s.phase < 0 || s.phase === HOME) return
    s.hold = on
    if (on && s.phase !== FLY && ref.current) {
      s.phase = FLY
      s.y -= 1
      s.a = 0.5
      s.v = 170
      s.up = 280 // the throw
      s.dist = s.bonus = 0
      s.stall = false
      s.drafts.length = s.dots.length = 0
      s.edge = ref.current.clientWidth * 0.28 + 200
      for (const p of s.trail) p.x = -99
    }
    wake()
  }
  const key = (e: KeyboardEvent, on: boolean) => {
    if (e.key !== ' ' && e.key !== 'ArrowUp') return
    e.preventDefault()
    if (!(on && e.repeat)) press(on)
  }
  const play = open && !reduced

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      <div
        ref={(el) => {
          s.sky = el
        }}
        role={play ? 'button' : undefined}
        tabIndex={play ? 0 : undefined}
        aria-label={play ? hint : undefined}
        aria-hidden={play ? undefined : true}
        onPointerDown={(e) => {
          if (!play || e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          press(true)
        }}
        onPointerUp={() => press(false)}
        onPointerCancel={() => press(false)}
        onBlur={() => press(false)}
        onKeyDown={(e) => play && key(e, true)}
        onKeyUp={(e) => play && key(e, false)}
        style={{
          height: open ? (reduced ? 40 : height) : 0,
          transition: reduced ? undefined : 'height .35s cubic-bezier(.2,.8,.2,1)',
          cursor: play ? 'pointer' : undefined,
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          borderRadius: 8,
          outlineOffset: -2,
        }}
      />
      {children}
    </AnticHost>
  )
}

/** Side view of a paper dart, nose to the right, centred on (x, y). */
function drawPlane(ctx: CanvasRenderingContext2D, x: number, y: number, pitch: number, scale: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-pitch)
  ctx.scale(scale, scale)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1
  // cool outline so a white plane still reads on a light page
  ctx.strokeStyle = 'rgba(110,140,185,.75)'
  for (let fold = 1; fold >= 0; fold--) {
    ctx.beginPath()
    ctx.moveTo(15, 1)
    ctx.lineTo(-7, 1)
    if (fold) ctx.lineTo(-9, 7)
    else ctx.lineTo(-12, -8)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    if (fold) {
      ctx.fillStyle = 'rgba(70,95,140,.4)'
      ctx.fill()
    }
    ctx.stroke()
  }
  ctx.restore()
}
