import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SnowGlobeCardProps extends AnticProps {
  /** What is inside the glass: a logo, an avatar, a number. */
  children?: ReactNode
  /** Width of the glass in px. Default 230. */
  size?: number
  /** How many flakes. Default 170. */
  flakes?: number
  /** How long the snow stays up after a shake. Default 1. */
  float?: number
  /** Colour of the snow. Default white. */
  snowColor?: string
  /** Colour of the sky inside. Default a winter blue. */
  skyColor?: string
  /** Colour of the stand. Default dark red. */
  baseColor?: string
  /** Words on the stand. Default "Shake me". */
  label?: string
  /** Called once per good shake. */
  onShake?: () => void
  className?: string
  style?: CSSProperties
}

interface Flake {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Column it is lying in, or -1 while it is in the air. */
  col: number
  /** Which way and how fast it likes to swirl. */
  swirl: number
}

const { hypot, sin, cos, sqrt, exp, min, max, abs, round } = Math
const COLS = 40
const PAD = 90 // room for the globe to be dragged about in

/**
 * A snow globe with your content inside. Grab it and shake: the flakes are
 * thrown about in the glass, whirl into a blizzard and drift back down into
 * a bank at the bottom. Let go and the globe swings back to its place.
 */
export function SnowGlobeCard({
  children,
  size = 230,
  flakes = 170,
  float = 1,
  snowColor = '#ffffff',
  skyColor = '#2f6db5',
  baseColor = '#8f2435',
  label = 'Shake me',
  onShake,
  className,
  style,
  ...schedule
}: SnowGlobeCardProps) {
  const enabled = useEnabled(schedule)
  const globe = useRef<HTMLDivElement | null>(null)
  const s = useRef({
    list: [] as Flake[],
    pile: new Float32Array(COLS),
    size: 0,
    // where the globe is, how fast it goes, and where the hand wants it
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    tilt: 0,
    held: -1,
    ox: 0,
    oy: 0,
    dragged: false,
    /** How stirred up the snow is, 0 to 1. */
    storm: 0,
    spin: 1,
    calm: true,
  }).current
  const R = size / 2

  /** Height of the bare snow bank, from the centre of the glass. */
  const bank = (x: number) => R * (0.62 + 0.05 * sin(x / R * 3 + 1) + 0.05 * (x / R) ** 2)

  const draw = ({ ctx, w, h, dt, t, reduced }: Frame) => {
    const el = globe.current
    if (!el) return false
    if (s.size !== size || s.list.length !== flakes) {
      s.size = size
      s.pile.fill(0)
      s.list = Array.from({ length: flakes }, (_, i) => {
        // a few are still coming down when you first see it
        const a = rand(0, TAU)
        const d = sqrt(Math.random()) * R * 0.85
        return { x: cos(a) * d, y: i % 3 ? sin(a) * d * 0.9 : -rand(0, R * 0.8), vx: 0, vy: 0, r: rand(1, 2.7) * sqrt(R / 115), col: -1, swirl: rand(0.4, 1.4) * (i % 5 ? 1 : -1) }
      })
    }

    // the globe follows the hand, or springs back to its place
    const { vx, vy } = s
    if (!reduced && dt) {
      if (s.held >= 0) {
        const f = 1 - exp(-26 * dt)
        const nx = lerp(s.x, s.tx, f)
        const ny = lerp(s.y, s.ty, f)
        s.vx = (nx - s.x) / dt
        s.vy = (ny - s.y) / dt
        s.x = nx
        s.y = ny
      } else {
        s.vx += (-s.x * 190 - s.vx * 15) * dt
        s.vy += (-s.y * 190 - s.vy * 15) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
      }
      s.tilt = lerp(s.tilt, clamp(s.vx * 0.00042 + s.x * 0.0012, -0.5, 0.5), 1 - exp(-14 * dt))
    }
    // what the snow feels is the change in the speed of the glass
    const jx = clamp(s.vx - vx, -900, 900)
    const jy = clamp(s.vy - vy, -900, 900)
    const jolt = hypot(jx, jy)
    s.storm = min(1, s.storm * exp((-dt * 0.55) / max(0.1, float)) + (jolt > 60 ? jolt / 1500 : 0))
    if (jolt > 90) s.spin = jx > 0 ? -1 : 1
    if (s.storm > 0.5 && s.calm) {
      s.calm = false
      onShake?.()
    } else if (s.storm < 0.15) s.calm = true
    el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${s.tilt.toFixed(4)}rad)`

    /* snow */
    const colOf = (x: number) => clamp(((x / R + 1) * COLS * 0.5) | 0, 0, COLS - 1)
    let moving = 0
    const storm = s.storm
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.translate(R, R)
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, R - 2, 0, TAU)
    ctx.clip()
    ctx.fillStyle = snowColor
    // the bank grows with what is lying on it
    ctx.beginPath()
    ctx.moveTo(-R, R)
    for (let i = 0; i < COLS; i++) {
      const x = ((i + 0.5) / COLS) * 2 * R - R
      const lie = (s.pile[max(0, i - 1)] + s.pile[i] * 2 + s.pile[min(COLS - 1, i + 1)]) / 4
      ctx.lineTo(x, bank(x) - lie)
    }
    ctx.lineTo(R, R)
    ctx.fill()
    const shade = ctx.createLinearGradient(0, R * 0.5, 0, R)
    shade.addColorStop(0, 'rgba(60,100,160,0)')
    shade.addColorStop(1, 'rgba(40,70,130,.55)')
    ctx.fillStyle = shade
    ctx.fillRect(-R, R * 0.5, size, R / 2)
    ctx.fillStyle = snowColor

    const loft = 60 * storm
    const swirl = 520 * storm * s.spin
    ctx.beginPath()
    for (const f of s.list) {
      if (reduced && f.col < 0) {
        f.col = colOf(f.x)
        f.y = bank(f.x) - rand(0, 3)
      }
      if (f.col >= 0 && jolt > 40 && Math.random() < jolt / 260) {
        s.pile[f.col] = max(0, s.pile[f.col] - f.r * 0.5)
        f.col = -1
        f.vy = -rand(60, 320) * min(1, jolt / 300)
        f.vx = rand(-90, 90)
      }
      if (f.col < 0) {
        moving++
        const d = hypot(f.x, f.y) || 1
        f.vx -= jx * 0.75 * abs(f.swirl)
        f.vy -= jy * 0.75 * abs(f.swirl)
        // round and round, and in from the glass, so it never clings there
        f.vx += ((-f.y / d) * swirl * f.swirl - f.x * storm * (d / R) * 7 + sin(t * 2.1 + f.swirl * 40) * 22) * dt
        f.vy += ((f.x / d) * swirl * f.swirl - f.y * storm * (d / R) * 7 + (26 + f.r * 14 - loft * rand(0.4, 1.9)) * 2.2) * dt
        const drag = exp(-2.1 * dt)
        f.vx *= drag
        f.vy *= drag
        f.x += f.vx * dt
        f.y += f.vy * dt
        const e = hypot(f.x, f.y)
        const lim = R - 5
        if (e > lim) {
          const nx = f.x / e
          const ny = f.y / e
          f.x = nx * lim
          f.y = ny * lim
          const out = f.vx * nx + f.vy * ny
          if (out > 0) {
            f.vx -= out * nx * 1.35
            f.vy -= out * ny * 1.35
          }
        }
        const c = colOf(f.x)
        const top = bank(f.x) - s.pile[c]
        if (f.y > top) {
          f.y = top
          f.vx *= 0.4
          if (storm < 0.3 && dt) {
            // it slides to the lowest spot nearby
            for (const n of [c, c - 1, c + 1, c - 2, c + 2]) {
              if (n > 5 && n < COLS - 6 && (f.col < 0 || s.pile[n] < s.pile[f.col] - 1)) f.col = n
            }
            if (f.col < 0) f.col = clamp(c, 6, COLS - 7)
            s.pile[f.col] += f.r * 0.5
          } else f.vy = -abs(f.vy) * 0.5 - 40 * storm
        }
      }
      ctx.moveTo(f.x + f.r, f.y)
      ctx.arc(f.x, f.y, f.r, 0, TAU)
    }
    ctx.fill()
    // a white-out at the height of it
    ctx.globalAlpha = storm * storm * 0.35
    ctx.fillRect(-R, -R, size, size)
    ctx.globalAlpha = 1
    ctx.restore()
    glass(ctx, R)
    stand(ctx, R, baseColor)
    ctx.restore()
    return s.held >= 0 || moving > 0 || storm > 0.02 || hypot(s.x, s.y, s.vx / 9, s.vy / 9) > 0.3
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  const press = (e: PointerEvent) => {
    if (!enabled || s.held >= 0 || e.button) return
    s.held = e.pointerId
    s.dragged = false
    s.ox = e.clientX - s.x
    s.oy = e.clientY - s.y
    s.tx = s.x
    s.ty = s.y
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== s.held) return
    const x = e.clientX - s.ox
    const y = e.clientY - s.oy
    if (!s.dragged && hypot(x - s.tx, y - s.ty) > 4) {
      s.dragged = true
      globe.current?.setPointerCapture(e.pointerId)
    }
    // the further it is pulled, the harder it is to pull
    const d = hypot(x, y) || 1
    const k = (PAD * (1 - exp(-d / PAD))) / d
    s.tx = x * k
    s.ty = y * k
    if (globe.current) globe.current.style.cursor = 'grabbing'
    wake()
  }
  const drop = () => {
    s.held = -1
    if (globe.current) globe.current.style.cursor = 'grab'
    wake()
  }
  const shake = () => {
    s.storm = 1
    s.vx += 1500 * (s.spin = -s.spin)
    for (const f of s.list) {
      f.col = -1
      f.vx = rand(-300, 300)
      f.vy = -rand(100, 420)
    }
    s.pile.fill(0)
    wake()
  }

  return (
    <div className={className} data-antic="" style={{ position: 'relative', width: size, height: round(size * 1.24), ...style }}>
      <div
        ref={globe}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={drop}
        onClickCapture={(e) => {
          // a shake is not a click on what is inside
          if (s.dragged && e.detail) e.stopPropagation()
        }}
        style={{ position: 'absolute', inset: 0, cursor: 'grab', touchAction: 'none', userSelect: 'none', transformOrigin: '50% 60%' }}
      >
        <div
          style={{
            width: size,
            height: size,
            boxSizing: 'border-box',
            padding: `${size * 0.12}px ${size * 0.14}px ${size * 0.17}px`,
            borderRadius: '50%',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            background: `radial-gradient(circle at 50% 78%, rgba(255,255,255,.55), transparent 60%), linear-gradient(rgba(5,10,40,.5), transparent 75%), ${skyColor}`,
          }}
        >
          {children}
        </div>
        <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
        {label && (
          <button
            type="button"
            onClick={shake}
            style={{
              position: 'absolute',
              left: '50%',
              top: size * 1.08,
              transform: 'translateX(-50%)',
              padding: '3px 12px',
              border: 0,
              borderRadius: 4,
              background: 'linear-gradient(#f7dc92,#c8973c)',
              boxShadow: 'inset 0 0 0 1px rgba(90,50,0,.45), 0 1px 2px rgba(0,0,0,.4)',
              color: '#4a2c06',
              font: `700 ${round(size * 0.052)}px system-ui,sans-serif`,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        )}
      </div>
    </div>
  )
}

function glass(ctx: CanvasRenderingContext2D, R: number) {
  const g = ctx.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.3, 0, 0, R)
  g.addColorStop(0, 'rgba(255,255,255,0)')
  g.addColorStop(0.82, 'rgba(10,20,60,.08)')
  g.addColorStop(1, 'rgba(10,20,60,.5)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, TAU)
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(225,240,255,.7)'
  ctx.beginPath()
  ctx.arc(0, 0, R - 1.5, 0, TAU)
  ctx.stroke()
  // the long shine down one side, and its echo across from it
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(255,255,255,.55)'
  ctx.lineWidth = R * 0.075
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.86, 3.35, 4.15)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.86, 4.36, 4.44)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,.2)'
  ctx.lineWidth = R * 0.03
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.9, 0.1, 1)
  ctx.stroke()
}

function stand(ctx: CanvasRenderingContext2D, R: number, color: string) {
  const ring = (y: number, half: number, tall: number, flare: number) => {
    ctx.beginPath()
    ctx.moveTo(-half, y)
    ctx.quadraticCurveTo(0, y + R * 0.09, half, y)
    ctx.lineTo(half + flare, y + tall)
    ctx.quadraticCurveTo(0, y + tall + R * 0.11, -half - flare, y + tall)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    const g = ctx.createLinearGradient(-half - flare, 0, half + flare, 0)
    g.addColorStop(0, 'rgba(0,0,0,.6)')
    g.addColorStop(0.28, 'rgba(255,255,255,.3)')
    g.addColorStop(0.5, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,0,0,.6)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.28)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-half, y + 0.6)
    ctx.quadraticCurveTo(0, y + R * 0.09, half, y + 0.6)
    ctx.stroke()
  }
  ring(R * 0.84, R * 0.6, R * 0.13, R * 0.05)
  ring(R * 0.98, R * 0.66, R * 0.36, R * 0.1)
}
