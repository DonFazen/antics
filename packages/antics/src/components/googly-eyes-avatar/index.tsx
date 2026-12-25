import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface GooglyEyesAvatarProps extends AnticProps {
  /** The avatar or image the eyes sit on. */
  children: ReactNode
  /** Eye centres as `[x, y]` fractions of the box. Default: two eyes, side by side. */
  eyes?: [number, number][]
  /** Eye radius as a fraction of the shorter side. Default 0.15. */
  size?: number
  /** Colour of the white of the eye. */
  color?: string
  /** Pupil colour. */
  pupil?: string
  className?: string
  style?: CSSProperties
}

const MAX_EYES = 8
const EYES: [number, number][] = [
  [0.34, 0.42],
  [0.66, 0.42],
]
const BLINK = 0.24 // seconds
const MAX_SPEED = 30 // pupil speed limit, in dish radii per second

/**
 * Sticks a pair of googly eyes on whatever you wrap. The pupils are little
 * weights on springs: they follow the cursor, come loose and rattle around
 * the rim when the cursor whacks past or the page scrolls fast, and blink
 * when the avatar is clicked.
 */
export function GooglyEyesAvatar({
  children,
  eyes = EYES,
  size = 0.15,
  color = '#fff',
  pupil = '#14161c',
  className,
  style,
  ...schedule
}: GooglyEyesAvatarProps) {
  const enabled = useEnabled(schedule)
  // Pupil positions and speeds are in units of the dish radius (0 centre, 1 rim).
  const s = useRef({
    x: new Float32Array(MAX_EYES),
    y: new Float32Array(MAX_EYES),
    vx: new Float32Array(MAX_EYES),
    vy: new Float32Array(MAX_EYES),
    /** 1 just after a knock (gravity rules), easing back to 0 (the gaze spring rules). */
    loose: 0,
    blink: 0,
    wasDown: false,
    px: -1e4,
    py: 0,
    top: 0,
    scrolled: 0,
  }).current

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const n = Math.min(eyes.length, MAX_EYES)
    const R = size * Math.min(w, h)
    if (R <= 0) return false
    const pr = R * 0.52 // pupil radius
    const reach = R * 0.94 - pr // how far the pupil centre can travel
    const seen = pointer.x > -1e3

    if (!reduced) {
      if (pointer.down && !s.wasDown && pointer.inside) s.blink = BLINK
      // a fast pass across the avatar knocks the pupils loose, even if it jumps right over it between two frames
      let hit = pointer.inside
      if (!hit && s.px > -1e3 && !(pointer.down && !s.wasDown)) {
        for (let k = 1; k < 8 && !hit; k++) {
          const x = s.px + ((pointer.x - s.px) * k) / 8
          const y = s.py + ((pointer.y - s.py) * k) / 8
          hit = x > 0 && y > 0 && x < w && y < h
        }
      }
      if (hit && Math.hypot(pointer.vx, pointer.vy) > 900) {
        s.loose = 1
        for (let i = 0; i < n; i++) {
          s.vx[i] = clamp(s.vx[i] + pointer.vx * 0.004 * rand(0.5, 1.5), -MAX_SPEED, MAX_SPEED)
          s.vy[i] = clamp(s.vy[i] + pointer.vy * 0.004 * rand(0.5, 1.5), -MAX_SPEED, MAX_SPEED)
        }
      }
    }
    s.wasDown = pointer.down
    s.px = pointer.x
    s.py = pointer.y

    // eyelid: shut fast, open a little slower
    const phase = 1 - s.blink / BLINK
    const lid = s.blink > 0 ? (phase < 0.4 ? phase / 0.4 : (1 - phase) / 0.6) : 0
    const shut = lid * lid * (3 - 2 * lid)
    const grip = 1 - s.loose
    let moving = s.blink > 0 || s.loose > 0

    for (let i = 0; i < n; i++) {
      const ex = eyes[i][0] * w
      const ey = eyes[i][1] * h
      // where this eye wants to look: toward the pointer, or resting low before it has moved
      let tx = 0
      let ty = 0.35
      if (seen && !reduced) {
        const dx = pointer.x - ex
        const dy = pointer.y - ey
        const d = Math.hypot(dx, dy) || 1
        const m = (0.82 * Math.min(1, d / (R * 3))) / d
        tx = dx * m
        ty = dy * m
      }
      if (reduced) {
        s.x[i] = tx
        s.y[i] = ty
      } else {
        // gaze spring (slightly underdamped, so it overshoots a touch) blended with gravity
        s.vx[i] += ((tx - s.x[i]) * 140 * grip - s.vx[i] * (14 * grip + 1.2)) * dt
        s.vy[i] += ((ty - s.y[i]) * 140 * grip - s.vy[i] * (14 * grip + 1.2) + 45 * s.loose) * dt
        s.x[i] += s.vx[i] * dt
        s.y[i] += s.vy[i] * dt
        const d = Math.hypot(s.x[i], s.y[i])
        if (d > 1) {
          // hit the rim: push back inside and bounce off it
          const nx = s.x[i] / d
          const ny = s.y[i] / d
          s.x[i] = nx
          s.y[i] = ny
          const out = s.vx[i] * nx + s.vy[i] * ny
          if (out > 0) {
            s.vx[i] -= 1.55 * out * nx
            s.vy[i] -= 1.55 * out * ny
          }
        }
        if (Math.abs(s.vx[i]) + Math.abs(s.vy[i]) > 0.02 || Math.abs(tx - s.x[i]) + Math.abs(ty - s.y[i]) > 0.004) moving = true
      }

      ctx.save()
      ctx.translate(ex, ey)
      ctx.scale(1, 1 - 0.9 * shut)
      ctx.fillStyle = 'rgba(0,0,0,.28)' // soft shadow so the eye sits on the picture
      disc(ctx, 0, R * 0.1, R * 1.04)
      ctx.fillStyle = color
      disc(ctx, 0, 0, R)
      ctx.strokeStyle = 'rgba(20,22,28,.55)'
      ctx.lineWidth = Math.max(1, R * 0.07)
      ctx.stroke()
      const px = s.x[i] * reach
      const py = s.y[i] * reach
      ctx.fillStyle = pupil
      disc(ctx, px, py, pr)
      ctx.globalAlpha = 0.85
      ctx.fillStyle = color
      disc(ctx, px - pr * 0.32, py - pr * 0.34, pr * 0.24)
      ctx.restore()
    }

    if (reduced) return false
    s.blink = Math.max(0, s.blink - dt)
    s.loose = Math.max(0, s.loose - dt / 1.4)
    return moving
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // Fast scrolling shakes the pupils: they lag behind the picture as it moves.
  useEffect(() => {
    if (!enabled) return
    const onScroll = () => {
      const c = ref.current
      if (!c) return
      const top = c.getBoundingClientRect().top
      const now = performance.now()
      const dy = top - s.top
      // only trust the jump if we saw the previous position a moment ago
      if (now - s.scrolled < 200 && Math.abs(dy) > 4) {
        s.loose = 1
        for (let i = 0; i < MAX_EYES; i++) s.vy[i] = clamp(s.vy[i] - dy * 0.4 * rand(0.6, 1.4), -MAX_SPEED, MAX_SPEED)
        wake()
      }
      s.top = top
      s.scrolled = now
    }
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    return () => window.removeEventListener('scroll', onScroll, true)
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
