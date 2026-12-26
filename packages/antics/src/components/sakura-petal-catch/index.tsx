import { useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SakuraPetalCatchProps extends AnticProps {
  /** The element petals fall past. Caught petals are pressed along its top edge. */
  children: ReactNode
  /** Petals per second. Default 1.1. */
  rate?: number
  /** Petals needed to fill the row, 3 to 24 (fewer on a narrow element). Default 12. */
  goal?: number
  /** Scale of the petals. Default 1. */
  size?: number
  /** Petal colour. Default pale pink. */
  color?: string
  /** Second, deeper petal colour. Default rose pink. */
  accent?: string
  /** Called for each catch, with how many are in the row. */
  onCatch?: (count: number) => void
  /** Called when the row is full, just before the petals blow away. */
  onFull?: () => void
  className?: string
  style?: CSSProperties
}

interface Petal {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  ph: number
  r: number
  /** 0 falling, 1 gliding to its place in the row, 2 pressed. */
  st: number
  c: number
  x0: number
  y0: number
  slot: number
}

const TOP = 70 // canvas reach above the element
const SIDE = 30
const BOTTOM = 24
const MAX_FALLING = 14
const MAX_ROW = 24
const CALM = 90 // px/s: slower than this is a gentle hand, faster stirs the air

/**
 * Cherry petals drift down past whatever you wrap. A quick cursor pushes
 * them away on the air it stirs; a slow, gentle approach catches one, and
 * caught petals line up along the top edge until the row is full.
 */
export function SakuraPetalCatch({
  children,
  rate = 1.1,
  goal = 12,
  size = 1,
  color = '#ffc4d8',
  accent = '#f58fb4',
  onCatch,
  onFull,
  className,
  style,
  ...schedule
}: SakuraPetalCatchProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    petals: [] as Petal[],
    count: 0,
    spawn: 0,
    gust: 0,
    seeded: false,
  }).current

  const add = (x: number, y: number, st: number): Petal => {
    const p = { x, y, vx: 0, vy: rand(30, 55), rot: st ? rand(-0.45, 0.45) : rand(0, TAU), vr: rand(-2, 2), ph: rand(0, TAU), r: rand(4.6, 6.6) * size, st, c: 0, x0: 0, y0: 0, slot: st ? s.count++ : 0 }
    s.petals.push(p)
    return p
  }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    const bw = w - SIDE * 2
    if (bw <= 0) return
    const slots = clamp(Math.floor((bw - 28) / 13) + 1, 3, clamp(goal, 3, MAX_ROW))
    const gap = Math.min(15, (bw - 28) / (slots - 1))
    const px = pointer.x
    const py = pointer.y
    const speed = Math.hypot(pointer.vx, pointer.vy)
    ctx.clearRect(0, 0, w, h)

    if (!s.seeded) {
      // a few already pressed and a few in the air, so there is something to reach for
      s.seeded = true
      for (let i = 0; i < 3; i++) add(0, 0, 2)
      for (let i = 0; i < 5; i++) add(rand(20, w - 20), rand(28, h * 0.8), 0)
    }
    if (!reduced) {
      let falling = 0
      for (const p of s.petals) if (!p.st) falling++
      s.spawn = Math.min(1, s.spawn + dt * rate)
      if (s.spawn >= 1 && falling < MAX_FALLING) {
        s.spawn = 0
        add(rand(0, w), -8, 0)
      }
      // a full row is admired for a moment, then a gust carries it off
      if (s.gust > 0 && (s.gust -= dt) <= 0) {
        for (const p of s.petals) {
          if (p.st !== 2) continue
          p.st = 0
          p.vx = rand(150, 320)
          p.vy = rand(-230, -60)
          p.vr = rand(-9, 9)
        }
        s.count = 0
        s.gust = 0
      }
    }

    let still = true

    /* empty places in the row */
    ctx.fillStyle = color
    ctx.globalAlpha = 0.2
    for (let i = s.count; i < slots; i++) ctx.fillRect(SIDE + 13 + i * gap, TOP - 4, 2, 2)

    for (let i = s.petals.length - 1; i >= 0; i--) {
      const p = s.petals[i]
      const sx = SIDE + 14 + p.slot * gap
      const sy = TOP - p.r * 0.7
      let flip = 1
      if (p.st === 2) {
        p.x = sx
        p.y = sy
      } else if (p.st === 1) {
        p.c = reduced ? 1 : Math.min(1, p.c + dt * 2)
        const e = p.c * p.c * (3 - 2 * p.c)
        p.x = lerp(p.x0, sx, e)
        p.y = lerp(p.y0, sy, e) - Math.sin(e * Math.PI) * 18
        p.rot = lerp(p.rot, ((p.ph * 7) % 1) - 0.5, reduced ? 1 : dt * 7)
        if (p.c >= 1) {
          p.st = 2
          if (p.slot >= slots - 1) {
            s.gust = 1.1
            onFull?.()
          }
        }
      } else {
        const dx = p.x - px
        const dy = p.y - py
        const d = Math.hypot(dx, dy)
        // reduced motion: stay awake until the hand on this petal has come to rest
        if (reduced && d < 15 && s.count < slots) still = false
        if (d < 15 && speed < CALM && s.count < slots && s.gust <= 0) {
          // a gentle hand: caught
          p.st = 1
          p.c = 0
          p.x0 = p.x
          p.y0 = p.y
          p.rot %= TAU
          p.slot = s.count++
          onCatch?.(s.count)
        } else if (!reduced) {
          if (d < 80 && speed > CALM) {
            // the air a quick cursor pushes ahead of itself
            const k = (1 - d / 80) * dt
            p.vx += (pointer.vx * 1.1 + (dx / (d || 1)) * speed * 0.7) * k
            p.vy += (pointer.vy * 1.1 + (dy / (d || 1)) * speed * 0.7) * k
            p.vr += rand(-30, 30) * k
          }
          p.vy += (30 + p.r * 4 - p.vy) * 1.4 * dt
          p.vx *= 1 - 1.6 * dt
          p.vr *= 1 - 0.8 * dt
          p.x += (p.vx + Math.sin(t * 1.5 + p.ph) * 20) * dt
          p.y += p.vy * dt
          p.rot += (p.vr + p.vx * 0.02) * dt
          flip = Math.cos(t * 2.2 + p.ph)
          if (Math.abs(flip) < 0.18) flip = 0.18
          if (p.y > h + 10 || p.y < -80 || p.x < -40 || p.x > w + 40) {
            s.petals[i] = s.petals[s.petals.length - 1]
            s.petals.pop()
            continue
          }
        }
      }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.scale(p.r, p.r * flip)
      ctx.beginPath()
      ctx.moveTo(0, 1)
      ctx.bezierCurveTo(-1, 0.45, -0.85, -0.75, -0.2, -1)
      ctx.lineTo(0, -0.7)
      ctx.lineTo(0.2, -1)
      ctx.bezierCurveTo(0.85, -0.75, 1, 0.45, 0, 1)
      ctx.fillStyle = p.ph % 1 < 0.38 ? accent : color
      // fade near the top so nothing pops in or is cut off at the canvas edge
      ctx.globalAlpha = clamp((p.y - 4) / 22, 0, 0.94)
      ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha = 1
    return !reduced || !still
  }

  const { ref } = useAnticCanvas(draw, enabled)

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BOTTOM, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
