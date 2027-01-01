import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface GooglyEyesStickerProps extends AnticProps {
  /** The element that gets the eyes. */
  children: ReactNode
  /**
   * Where each pair starts, as `[x, y]` fractions of the element
   * (`[0.5, 0]` is the middle of the top edge). Default one pair there.
   */
  eyes?: [number, number][]
  /** Radius of the bigger eye in px. Default 12. */
  size?: number
  /** Let people peel a pair off and stick it somewhere else. Default true. */
  draggable?: boolean
  /** How far outside the element a pair can be stuck, in px. Default 36. */
  reach?: number
  /** Eye colour. */
  color?: string
  /** Pupil colour. */
  pupil?: string
  className?: string
  style?: CSSProperties
}

interface Eye {
  x: number // pupil offset from the middle of the eye
  y: number
  vx: number
  vy: number
}
interface Pair {
  fx: number
  fy: number
  lift: number // 0 stuck down, 1 peeled off
  lv: number
  eyes: [Eye, Eye]
}

const DEFAULT_EYES: [number, number][] = [[0.5, 0]]
const MAX_PAIRS = 8
const SMALL = 0.86 // the second eye is a little smaller, as on every craft-shop sheet

/**
 * Sticks pairs of googly eyes on whatever you wrap. The pupils follow the
 * cursor on wobbly springs, rattle when the page scrolls, and each pair can
 * be peeled off and stuck somewhere else.
 */
export function GooglyEyesSticker({
  children,
  eyes = DEFAULT_EYES,
  size = 12,
  draggable = true,
  reach = 36,
  color = '#fff',
  pupil = '#15171c',
  className,
  style,
  ...schedule
}: GooglyEyesStickerProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    key: '',
    pairs: [] as Pair[],
    grab: null as Pair | null,
    x0: 0, // where the press began, client px
    y0: 0,
    dragged: false,
    gx: 0, // grab offset, pointer to pair
    gy: 0,
    top: 0, // last seen canvas position, to feel scrolling
  }).current

  // Start again only when the positions really change, not on every render.
  const key = eyes.join()
  if (s.key !== key) {
    s.key = key
    s.pairs = eyes.slice(0, MAX_PAIRS).map(([fx, fy]) => ({
      fx,
      fy,
      lift: 0,
      lv: 0,
      eyes: [
        { x: 0, y: 0, vx: 0, vy: 0 },
        { x: 0, y: 0, vx: 0, vy: 0 },
      ],
    }))
  }

  const draw = ({ ctx, canvas, w, h, dt: raw, pointer, reduced }: Frame) => {
    const dt = Math.max(raw, 0)
    const ew = w - reach * 2
    const eh = h - reach * 2
    const dpr = canvas.width / w
    ctx.clearRect(0, 0, w, h)
    if (ew <= 0 || eh <= 0) return false
    const edge = size * 1.2 + 4 // a peeled pair is a little bigger and higher
    let busy = false

    for (const p of s.pairs) {
      let x = reach + p.fx * ew
      let y = reach + p.fy * eh
      let dx = 0
      let dy = 0
      if (s.grab === p) {
        if (pointer.down) {
          // follow the pointer, staying inside the canvas
          dx = clamp(pointer.x + s.gx, edge + size, w - edge - size) - x
          dy = clamp(pointer.y + s.gy, edge, h - edge) - y
          p.fx = ((x += dx) - reach) / ew
          p.fy = ((y += dy) - reach) / eh
        } else s.grab = null
      }
      const held = s.grab === p ? 1 : 0
      if (reduced) p.lift = held
      else {
        // an underdamped spring: the sticker pops up, and squashes as it lands
        p.lv += ((held - p.lift) * 320 - p.lv * 15) * dt
        p.lift += p.lv * dt
        if (held || Math.abs(p.lift) > 0.003 || Math.abs(p.lv) > 0.03) busy = true
      }

      for (let k = 0; k < 2; k++) {
        const e = p.eyes[k]
        const r = size * (k ? SMALL : 1)
        const ex = x + (k ? r : -size)
        const ey = y + (k ? 1.5 : 0)
        const pr = r * 0.5
        const lim = r - pr - 1.6 // how far the pupil can slide
        if (reduced) {
          e.x = 0
          e.y = lim * 0.55
        } else {
          // look toward the cursor, or droop if it has never been seen
          let tx = 0
          let ty = lim * 0.7
          if (pointer.x > -1e3) {
            const qx = pointer.x - ex
            const qy = pointer.y - ey
            const m = lim / (Math.hypot(qx, qy) + 28)
            tx = qx * m
            ty = qy * m
          }
          // the pupil is loose inside: when the sticker moves, it stays behind
          e.x -= dx
          e.y -= dy
          const stiff = k ? 150 : 195
          e.vx += ((tx - e.x) * stiff - e.vx * 8) * dt
          e.vy += ((ty - e.y) * stiff - e.vy * 8) * dt
          e.x += e.vx * dt
          e.y += e.vy * dt
          const d = Math.hypot(e.x, e.y)
          if (d > lim) {
            // rattle off the rim
            const nx = e.x / d
            const ny = e.y / d
            const vn = e.vx * nx + e.vy * ny
            e.x = nx * lim
            e.y = ny * lim
            if (vn > 0) {
              e.vx -= 1.55 * vn * nx
              e.vy -= 1.55 * vn * ny
            }
          }
          if (Math.abs(e.vx) + Math.abs(e.vy) > 1.5 || Math.abs(tx - e.x) + Math.abs(ty - e.y) > 0.12) busy = true
        }

        const lift = Math.max(p.lift, 0)
        ctx.save()
        ctx.translate(ex, ey - lift * 3)
        ctx.scale(1 + p.lift * 0.14, 1 + p.lift * 0.14)
        ctx.shadowColor = 'rgba(0,0,0,.42)'
        ctx.shadowBlur = (3 + lift * 9) * dpr
        ctx.shadowOffsetY = (1 + lift * 6) * dpr
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, TAU)
        ctx.fill()
        ctx.shadowColor = 'transparent'
        ctx.strokeStyle = 'rgba(24,28,38,.6)'
        ctx.lineWidth = 1.2
        ctx.stroke()
        // a soft crescent inside the rim reads as the plastic dome
        ctx.strokeStyle = 'rgba(110,128,160,.22)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, 0, r - 2.4, 0.15, 1.5)
        ctx.stroke()
        ctx.fillStyle = pupil
        ctx.beginPath()
        ctx.arc(e.x, e.y, pr, 0, TAU)
        ctx.fill()
        ctx.fillStyle = color
        ctx.globalAlpha = 0.85
        ctx.beginPath()
        ctx.arc(e.x - pr * 0.36, e.y - pr * 0.36, pr * 0.24, 0, TAU)
        ctx.fill()
        ctx.restore()
      }
    }
    return busy
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    /** Knock every pupil about. */
    const jolt = (vx: number, vy: number, only?: Pair) => {
      for (const p of s.pairs) {
        if (only && only !== p) continue
        for (const e of p.eyes) {
          e.vx += vx * rand(0.6, 1.2)
          e.vy += vy * rand(0.6, 1.2)
        }
      }
      wake()
    }
    /** The pair under a client point, remembering the grab offset. */
    const hit = (q: { clientX: number; clientY: number }) => {
      const c = ref.current
      if (!c || !draggable) return null
      const box = c.getBoundingClientRect()
      const x = q.clientX - box.left
      const y = q.clientY - box.top
      for (let i = s.pairs.length - 1; i >= 0; i--) {
        const p = s.pairs[i]
        const px = reach + p.fx * (box.width - reach * 2)
        const py = reach + p.fy * (box.height - reach * 2)
        if (Math.abs(x - px) < size * 2 + 3 && Math.abs(y - py) < size + 3) {
          s.gx = px - x
          s.gy = py - y
          return p
        }
      }
      return null
    }
    const press = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      s.dragged = false
      const p = e.button ? null : hit(e)
      if (!p) return
      s.grab = p
      s.x0 = e.clientX
      s.y0 = e.clientY
      jolt(rand(-160, 160), -220, p)
    }
    // Keep a drag on the eyes from selecting text or scrolling the page.
    const guard = (e: MouseEvent) => {
      if (isCovered(e, ref.current)) return
      if (hit(e)) e.preventDefault()
    }
    const slide = (e: TouchEvent) => {
      if (s.grab) e.preventDefault()
    }
    const travel = (e: PointerEvent) => {
      if (s.grab && Math.hypot(e.clientX - s.x0, e.clientY - s.y0) > 5) s.dragged = true
    }
    // A plain click on the eyes still reaches the button under them; the end of a drag does not.
    const click = (e: MouseEvent) => {
      if (s.dragged && e.detail) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      s.dragged = false
    }
    const scroll = () => {
      const c = ref.current
      if (!c) return
      const top = c.getBoundingClientRect().top
      jolt(0, clamp((s.top - top) * 22, -420, 420))
      s.top = top
    }
    s.top = ref.current?.getBoundingClientRect().top ?? 0
    window.addEventListener('pointerdown', press)
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchmove', slide, { passive: false })
    window.addEventListener('pointermove', travel)
    window.addEventListener('click', click, true)
    window.addEventListener('scroll', scroll, { passive: true, capture: true })
    return () => {
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchmove', slide)
      window.removeEventListener('pointermove', travel)
      window.removeEventListener('click', click, true)
      window.removeEventListener('scroll', scroll, { capture: true })
    }
  }, [enabled, draggable, reach, size])

  return (
    <AnticHost canvasRef={ref} bleed={reach} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
