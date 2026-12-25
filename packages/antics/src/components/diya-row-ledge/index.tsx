import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface DiyaRowLedgeProps extends AnticProps {
  /** The element the diyas sit on. */
  children: ReactNode
  /** How many diyas. Default: one per 60 px of width, at most 12. */
  count?: number
  /** How many are already burning at the start. Default 1. */
  startLit?: number
  /** Flame colour. Default a warm amber. */
  flameColor?: string
  /** Clay colour of the bowls. Default terracotta. */
  clayColor?: string
  /** Strength of the warm halo around each flame, 0 to 1. Default 1. */
  glow?: number
  /** Called each time the whole row ends up lit. */
  onAllLit?: () => void
  className?: string
  style?: CSSProperties
}

interface Diya {
  on: boolean
  /** Flame size, eased 0..1. */
  size: number
  /** Sideways lean of the flame tip in px, on a spring. */
  lean: number
  lv: number
  /** Seconds before a blown-out wick will take a light again. */
  cool: number
  phase: number
}
interface Smoke {
  x: number
  y: number
  vx: number
  life: number
}

const TOP = 60 // canvas reach above the element
const SIDE = 20 // and to each side, so leaning flames are not clipped
const MAX_DIYAS = 12
const MAX_SMOKE = 24
const FLAME_Y = 17 // flame centre, px above the ledge

/** Distance from point p to the stretch a-b the cursor covered since the last frame. */
function distSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax
  const dy = by - ay
  const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(px - ax - dx * k, py - ay - dy * k)
}

/**
 * A row of clay diyas along the top edge of whatever you wrap. Hover or tap a
 * wick to light it; sweep past quickly and the flames lean over and blow out.
 */
export function DiyaRowLedge({
  children,
  count,
  startLit = 1,
  flameColor = '#ffab2e',
  clayColor = '#b4552d',
  glow = 1,
  onAllLit,
  className,
  style,
  ...schedule
}: DiyaRowLedgeProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    diyas: [] as Diya[],
    smoke: [] as Smoke[],
    halo: null as CanvasGradient | null,
    seeded: false,
    all: false,
    /** Cursor position last frame, so a fast swipe cannot jump over a wick. */
    qx: -1e4,
    qy: 0,
  }).current

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const span = w - SIDE * 2
    if (span <= 0) return
    const n = clamp(Math.round(count ?? span / 60), 1, MAX_DIYAS)
    if (s.diyas.length !== n) {
      const old = s.diyas
      s.diyas = Array.from({ length: n }, (_, i) => old[i] ?? { on: false, size: 0, lean: 0, lv: 0, cool: 0, phase: rand(0, TAU) })
      if (!s.seeded) {
        s.seeded = true
        const lit = Math.min(startLit, n)
        for (let k = 0; k < lit; k++) s.diyas[Math.min(n - 1, Math.floor(((k + 0.5) * n) / lit))].on = true
      }
    }
    if (!s.halo) {
      s.halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 34)
      s.halo.addColorStop(0, 'rgba(255,178,66,.5)')
      s.halo.addColorStop(0.4, 'rgba(255,160,50,.16)')
      s.halo.addColorStop(1, 'rgba(255,150,40,0)')
    }
    ctx.clearRect(0, 0, w, h)

    const speed = Math.hypot(pointer.vx, pointer.vy)
    const qx = s.qx < -1e3 ? pointer.x : s.qx
    const qy = s.qx < -1e3 ? pointer.y : s.qy
    s.qx = pointer.x
    s.qy = pointer.y
    let lit = 0
    let busy = false
    for (let i = 0; i < n; i++) {
      const d = s.diyas[i]
      const x = SIDE + (span * (i + 0.5)) / n
      const dist = Math.hypot(pointer.x - x, pointer.y - (TOP - FLAME_Y))

      if (reduced) {
        if (dist < 22) d.on = true
        d.size = d.on ? 1 : 0
        d.lean = 0
      } else {
        d.cool -= dt
        if (d.on && speed > 650 && distSeg(x, TOP - FLAME_Y, qx, qy, pointer.x, pointer.y) < 38) {
          // a fast pass snuffs it and leaves a wisp of smoke
          d.on = false
          d.cool = 0.5
          d.lv += clamp(pointer.vx, -900, 900) * 0.2
          for (let j = 0; j < 3 && s.smoke.length < MAX_SMOKE; j++) {
            s.smoke.push({ x: x + d.lean * 0.5, y: TOP - FLAME_Y - j * 3, vx: rand(-7, 7) + pointer.vx * 0.015, life: 1 - j * 0.18 })
          }
        } else if (!d.on && d.cool <= 0 && dist < 22 && speed < 380) {
          d.on = true
        }
        // passing air pushes the flame over; a spring stands it back up
        const push = dist < 70 ? pointer.vx * (1 - dist / 70) * 1.1 : 0
        d.lv += (push - d.lean * 130 - d.lv * 11) * dt
        d.lean = clamp(d.lean + d.lv * dt, -13, 13)
        d.size += ((d.on ? 1 : 0) - d.size) * Math.min(1, dt * (d.on ? 7 : 16))
        // (an unlit wick under the cursor stays awake until it catches)
        if (d.on || dist < 22 || d.size > 0.01 || Math.abs(d.lv) > 1) busy = true
      }
      if (d.on) lit++
      drawDiya(ctx, x, d, reduced ? 0 : t, flameColor, clayColor, glow > 0 ? s.halo : null, glow)
    }

    /* smoke from snuffed wicks */
    ctx.fillStyle = '#b6bac6'
    for (let i = s.smoke.length - 1; i >= 0; i--) {
      const m = s.smoke[i]
      m.life -= dt * 0.9
      if (m.life <= 0) {
        s.smoke[i] = s.smoke[s.smoke.length - 1]
        s.smoke.pop()
        continue
      }
      m.y -= 24 * dt
      m.x += (m.vx + Math.sin(t * 3 + m.y * 0.12) * 7) * dt
      ctx.globalAlpha = m.life * 0.32
      ctx.beginPath()
      ctx.arc(m.x, m.y, 2 + (1 - m.life) * 5, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    if (lit === n && !s.all) onAllLit?.()
    s.all = lit === n
    return busy || s.smoke.length > 0
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

/** A teardrop with its round base at the origin and its tip at (tip, -hgt). */
function teardrop(ctx: CanvasRenderingContext2D, tip: number, hgt: number, wid: number) {
  ctx.beginPath()
  ctx.moveTo(tip, -hgt)
  ctx.bezierCurveTo(tip * 0.35 + wid * 1.2, -hgt * 0.45, wid, 0, 0, 0)
  ctx.bezierCurveTo(-wid, 0, tip * 0.35 - wid * 1.2, -hgt * 0.45, tip, -hgt)
  ctx.fill()
}

function drawDiya(
  ctx: CanvasRenderingContext2D,
  x: number,
  d: Diya,
  t: number,
  flame: string,
  clay: string,
  halo: CanvasGradient | null,
  glow: number,
) {
  const k = d.size
  // two sines out of step read as a flicker rather than a pulse
  const fl = t ? Math.sin(t * 11 + d.phase) * 0.07 + Math.sin(t * 27 + d.phase * 3) * 0.04 : 0
  ctx.save()
  ctx.translate(x, TOP)

  if (halo && k > 0.02) {
    ctx.translate(0, -FLAME_Y)
    ctx.globalAlpha = clamp(k * glow * (0.85 + fl * 2), 0, 1)
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(0, 0, 34, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.translate(0, FLAME_Y)
  }

  /* bowl */
  ctx.fillStyle = clay
  ctx.beginPath()
  ctx.moveTo(-14, -8)
  ctx.bezierCurveTo(-11, 3, 11, 3, 14, -8)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,232,196,.8)'
  for (let j = -1; j <= 1; j++) {
    ctx.beginPath()
    ctx.arc(j * 6, j ? -4 : -3, 1, 0, TAU)
    ctx.fill()
  }
  /* oil and rim */
  ctx.fillStyle = '#2b120a'
  ctx.strokeStyle = 'rgba(255,214,170,.6)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.ellipse(0, -8, 14, 3, 0, 0, TAU)
  ctx.fill()
  ctx.stroke()
  if (k > 0.02) {
    // the flame glinting on the oil
    ctx.globalAlpha = k * 0.55
    ctx.fillStyle = flame
    ctx.beginPath()
    ctx.ellipse(0, -8, 7, 1.4, 0, 0, TAU)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  /* wick */
  ctx.strokeStyle = '#3a2418'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, -8)
  ctx.lineTo(0, -12.5)
  ctx.stroke()

  if (k > 0.02) {
    const lean = d.lean + (t ? Math.sin(t * 7 + d.phase) * 0.9 : 0)
    ctx.translate(0, -11)
    ctx.fillStyle = flame
    teardrop(ctx, lean, 18 * k * (1 + fl), 4.6 * k)
    ctx.fillStyle = '#fff3c2'
    teardrop(ctx, lean * 0.5, 10 * k * (1 + fl), 2.4 * k)
  }
  ctx.restore()
}
